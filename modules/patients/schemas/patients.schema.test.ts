import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { findPatientSchema, listPatientsSchema, registerPatientSchema } from "./patients.schema";

afterEach(() => vi.useRealTimers());

const valid = {
  docType: "DNI",
  docNumber: "00000001",
  firstNames: "Prueba Uno",
  lastNames: "Ejemplo",
  birthDate: "2015-03-12",
};

const register = (changes: Record<string, unknown>) => registerPatientSchema.safeParse({ ...valid, ...changes });

const errorPaths = (result: ReturnType<typeof register>) => result.error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("document (RN-01, RN-03, RN-04)", () => {
  it.each([
    ["DNI", "00000001", "00000001"],
    ["DNI", " 0000 0001 ", "00000001"],
    ["CE", "000000003", "000000003"],
    ["CE", " ab12 cd34 ", "AB12CD34"],
    ["CE", "ABCDEF123456", "ABCDEF123456"],
    ["CE", "00000001", "00000001"],
  ])("accepts %s %j as %s", (docType, docNumber, normalized) => {
    expect(findPatientSchema.parse({ docType, docNumber })).toEqual({ docType, docNumber: normalized });
    expect(register({ docType, docNumber }).data).toMatchObject({ docType, docNumber: normalized });
  });

  it.each([
    ["DNI", ""],
    ["DNI", "0000001"],
    ["DNI", "000000001"],
    ["DNI", "0000000A"],
    ["CE", "0000003"],
    ["CE", "ABCDEF1234567"],
    ["CE", "0000-0003"],
  ])("rejects %s %j with an error on the number", (docType, docNumber) => {
    const found = findPatientSchema.safeParse({ docType, docNumber });
    expect(found.error?.issues.map((issue) => issue.path.join("."))).toEqual(["docNumber"]);
    expect(errorPaths(register({ docType, docNumber }))).toEqual(["docNumber"]);
  });

  it("rejects an unknown document type", () => {
    expect(errorPaths(register({ docType: "PASSPORT" }))).toEqual(["docType"]);
    expect(findPatientSchema.safeParse({ docType: "PASSPORT", docNumber: "00000001" }).success).toBe(false);
  });

  it("rejects a numeric document number, which would lose leading zeros", () => {
    expect(errorPaths(register({ docNumber: 12345678 }))).toEqual(["docNumber"]);
  });
});

describe("names (RN-05)", () => {
  it.each(["firstNames", "lastNames"])("trims and collapses spaces in %s", (field) => {
    expect(register({ [field]: "  María   José " }).data).toMatchObject({ [field]: "María José" });
  });

  it.each(["firstNames", "lastNames"])("accepts 100 characters in %s", (field) => {
    expect(register({ [field]: "a".repeat(100) }).success).toBe(true);
  });

  it.each(["firstNames", "lastNames"])("normalizes decomposed accents to NFC in %s", (field) => {
    const composed = "Jos\u00e9 Mu\u00f1oz";
    expect(register({ [field]: ` ${composed.normalize("NFD")} ` }).data).toMatchObject({ [field]: composed });
  });

  it.each(["firstNames", "lastNames"])("counts the 100 character limit of %s after NFC", (field) => {
    const decomposed = "e\u0301";
    expect(register({ [field]: decomposed.repeat(100) }).data).toMatchObject({ [field]: "\u00e9".repeat(100) });
    expect(errorPaths(register({ [field]: decomposed.repeat(101) }))).toEqual([field]);
  });

  it.each(
    ["firstNames", "lastNames"].flatMap((field) =>
      ["", "   ", "a".repeat(101), "Ana\nMaría", "Ana\tM", "Ana\u0000", "Ana\u2028M"].map((value) => [field, value]),
    ),
  )("rejects %s %j with an error on that field", (field, value) => {
    expect(errorPaths(register({ [field]: value }))).toEqual([field]);
  });
});

describe("birth date (RN-05)", () => {
  it.each(["", "12/03/2015", "2015-02-30", "2015-13-01", "1899-12-31"])("rejects %j", (birthDate) => {
    expect(errorPaths(register({ birthDate }))).toEqual(["birthDate"]);
  });

  it("accepts 1900-01-01", () => {
    expect(register({ birthDate: "1900-01-01" }).success).toBe(true);
  });

  it("accepts today in Lima and rejects a future date, evaluated at parse time", () => {
    vi.useFakeTimers();
    // 2026-11-08 22:00 in Lima
    vi.setSystemTime(new Date("2026-11-09T03:00:00Z"));
    expect(register({ birthDate: "2026-11-08" }).success).toBe(true);
    expect(errorPaths(register({ birthDate: "2026-11-09" }))).toEqual(["birthDate"]);
  });
});

describe("strict inputs without contact data (RN-07)", () => {
  it.each(["phone", "email", "createdBy", "classification"])("rejects the extra field %s", (key) => {
    expect(register({ [key]: "x" }).success).toBe(false);
    expect(findPatientSchema.safeParse({ docType: "DNI", docNumber: "00000001", [key]: "x" }).success).toBe(false);
  });

  it("declares no contact columns in the migration", () => {
    const sql = readFileSync(resolve(process.cwd(), "db/migrations/0007_persons_patients.sql"), "utf8");
    expect(sql).toContain("create table persons");
    expect(sql).toContain("create table patients");
    expect(sql).not.toMatch(/phone|mail|celular|tel[eé]fono|correo|mobile|contact/i);
  });
});

describe("list input (RN-12)", () => {
  const list = (changes: Record<string, unknown> = {}) => listPatientsSchema.safeParse({ q: "", page: 1, ...changes });

  it.each(["Jos\u00e9", "Mu\u00f1oz"])("turns the decomposed term %s into NFC (AC-23)", (term) => {
    expect(list({ q: term.normalize("NFD") }).data).toEqual({ q: term, page: 1 });
  });

  it("counts the 100 character limit after NFC", () => {
    expect(list({ q: "e\u0301".repeat(100) }).data).toEqual({ q: "\u00e9".repeat(100), page: 1 });
    expect(list({ q: "a".repeat(101) }).success).toBe(false);
  });

  it("collapses and trims spaces before counting", () => {
    expect(list({ q: "  Prueba \t  Dos  " }).data).toMatchObject({ q: "Prueba Dos" });
    expect(list({ q: ` ${"a".repeat(100)} ` }).success).toBe(true);
  });

  it.each(["", "   "])("accepts the empty term %j", (q) => {
    expect(list({ q }).data).toEqual({ q: "", page: 1 });
  });

  it.each([0, -1, 1.5, "1", undefined])("rejects the page %j", (page) => {
    expect(list({ page }).success).toBe(false);
  });

  it("rejects a term that is not text and an extra field", () => {
    expect(list({ q: 1 }).success).toBe(false);
    expect(list({ phone: "x" }).success).toBe(false);
  });
});
