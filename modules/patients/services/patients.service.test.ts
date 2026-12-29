import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sqlMock } = vi.hoisted(() => ({ sqlMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import { registerPatientSchema } from "../schemas/patients.schema";
import type { DocumentType, RegisterPatientInput } from "../types/patients.types";
import { findPatient, registerPatient } from "./patients.service";

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";

type Row = {
  id: string;
  doc_type: DocumentType;
  doc_number: string;
  first_names: string;
  last_names: string;
  birth_date: string;
};

// In-memory stand-in for persons + patients: one row per (doc_type, doc_number).
let stored: Map<string, Row>;

// Tagged-template call -> SQL text with parameters as `$`.
const sqlText = (call: unknown[]) => (call[0] as string[]).join("$").replace(/\s+/g, " ").trim();
const params = (call: unknown[]) => call.slice(1);
const calls = () => sqlMock.mock.calls as unknown[][];
const isWrite = (call: unknown[]) => /\b(insert|update|delete)\b/.test(sqlText(call));

async function fakeSql(strings: string[], ...values: string[]) {
  const [docType, docNumber] = values as [DocumentType, string];
  const key = `${docType}:${docNumber}`;
  if (!strings.join("").includes("insert")) {
    const row = stored.get(key);
    return row ? [row] : [];
  }
  if (stored.has(key)) return [];
  const [, , firstNames, lastNames, birthDate] = values;
  const row = {
    id: `person-${stored.size + 1}`,
    doc_type: docType,
    doc_number: docNumber,
    first_names: firstNames,
    last_names: lastNames,
    birth_date: birthDate,
  };
  stored.set(key, row);
  return [row];
}

const input = (overrides: Partial<RegisterPatientInput> = {}): RegisterPatientInput => ({
  docType: "DNI",
  docNumber: "00000002",
  firstNames: "Prueba Dos",
  lastNames: "Ejemplo",
  birthDate: "1990-05-10",
  ...overrides,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-29T17:00:00Z"));
  stored = new Map();
  sqlMock.mockReset();
  sqlMock.mockImplementation(fakeSql);
});

afterEach(() => vi.useRealTimers());

describe("findPatient", () => {
  it("returns the patient of the document with derived age and classification (AC-01)", async () => {
    await registerPatient(input(), ACTOR_ID);
    sqlMock.mockClear();

    await expect(findPatient({ docType: "DNI", docNumber: "00000002" })).resolves.toEqual({
      id: "person-1",
      docType: "DNI",
      docNumber: "00000002",
      firstNames: "Prueba Dos",
      lastNames: "Ejemplo",
      birthDate: "1990-05-10",
      age: 36,
      classification: "adult",
    });
    expect(calls()).toHaveLength(1);
    expect(sqlText(calls()[0])).toContain("birth_date::text");
    expect(sqlText(calls()[0])).toContain("where p.doc_type = $ and p.doc_number = $");
    expect(params(calls()[0])).toEqual(["DNI", "00000002"]);
    expect(calls().some(isWrite)).toBe(false);
  });

  it("returns null when the document has no patient (AC-02)", async () => {
    await expect(findPatient({ docType: "DNI", docNumber: "00000009" })).resolves.toBeNull();
  });

  it("propagates database errors", async () => {
    sqlMock.mockRejectedValue(new Error("boom"));

    await expect(findPatient({ docType: "DNI", docNumber: "00000002" })).rejects.toThrow("boom");
  });
});

describe("registerPatient", () => {
  it("creates person and patient in one statement, recording the creator (AC-02)", async () => {
    const result = await registerPatient(input(), ACTOR_ID);

    expect(result).toMatchObject({ existed: false, patient: { id: "person-1", classification: "adult" } });
    expect(calls()).toHaveLength(1);
    const text = sqlText(calls()[0]);
    expect(text).toMatch(/^with /);
    expect(text).toContain("insert into persons");
    expect(text).toContain("on conflict (doc_type, doc_number) do nothing");
    expect(text).toContain("insert into patients (person_id, birth_date, created_by)");
    expect(text).toContain("from new_person");
    expect(text).toContain("birth_date::text");
    expect(params(calls()[0])).toEqual(["DNI", "00000002", "Prueba Dos", "Ejemplo", "1990-05-10", ACTOR_ID]);
  });

  it("classifies a child as minor", async () => {
    const { patient } = await registerPatient(input({ birthDate: "2020-01-01" }), ACTOR_ID);

    expect(patient).toMatchObject({ age: 6, classification: "minor" });
  });

  it("keeps leading zeros and treats the same number with another type as another identity (AC-03)", async () => {
    const dni = registerPatientSchema.parse(input({ docNumber: " 0000 0001 " }));
    const ce = registerPatientSchema.parse(input({ docType: "CE", docNumber: "ab 000001" }));

    await expect(registerPatient(dni, ACTOR_ID)).resolves.toMatchObject({
      existed: false,
      patient: { docNumber: "00000001" },
    });
    await expect(registerPatient(ce, ACTOR_ID)).resolves.toMatchObject({
      existed: false,
      patient: { docType: "CE", docNumber: "AB000001" },
    });
    await expect(registerPatient({ ...dni, docType: "CE" }, ACTOR_ID)).resolves.toMatchObject({ existed: false });
    expect(stored.size).toBe(3);
  });

  it("returns the existing patient unchanged, reading it with a second statement (AC-09)", async () => {
    const first = await registerPatient(input(), ACTOR_ID);
    sqlMock.mockClear();

    const result = await registerPatient(input({ firstNames: "Otro", birthDate: "2020-01-01" }), ACTOR_ID);

    expect(result).toEqual({ existed: true, patient: first.patient });
    expect(stored.size).toBe(1);
    expect(calls()).toHaveLength(2);
    expect(isWrite(calls()[1])).toBe(false);
    expect(params(calls()[1])).toEqual(["DNI", "00000002"]);
  });

  it("answers two simultaneous registrations with one patient and no error (AC-10)", async () => {
    const results = await Promise.all([
      registerPatient(input(), ACTOR_ID),
      registerPatient(input(), ACTOR_ID),
    ]);

    expect(results.map((result) => result.existed).sort()).toEqual([false, true]);
    expect(results[0].patient).toEqual(results[1].patient);
    expect(stored.size).toBe(1);
  });

  it("gives each member of a family their own record without contact data (AC-11)", async () => {
    const first = await registerPatient(input(), ACTOR_ID);
    const second = await registerPatient(input({ docNumber: "00000003", firstNames: "Prueba Tres" }), ACTOR_ID);

    expect(second.existed).toBe(false);
    expect(second.patient.id).not.toBe(first.patient.id);
    expect(Object.keys(second.patient).sort()).toEqual(
      ["age", "birthDate", "classification", "docNumber", "docType", "firstNames", "id", "lastNames"],
    );
    expect(sqlText(calls()[0])).not.toMatch(/phone|email/);
  });

  it("fails if the document is taken but no patient can be read", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(registerPatient(input(), ACTOR_ID)).rejects.toThrow("Patient not found after conflict");
  });
});
