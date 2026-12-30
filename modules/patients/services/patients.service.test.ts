import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sqlMock } = vi.hoisted(() => ({ sqlMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import { listPatientsSchema, registerPatientSchema } from "../schemas/patients.schema";
import type { DocumentType, RegisterPatientInput } from "../types/patients.types";
import { findPatient, listPatients, registerPatient } from "./patients.service";

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";

type Row = {
  id: string;
  doc_type: DocumentType;
  doc_number: string;
  first_names: string;
  last_names: string;
  birth_date: string | null;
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

  it("leaves age and classification empty without a birth date (AC-07)", async () => {
    sqlMock.mockResolvedValue([
      { id: "person-1", doc_type: "DNI", doc_number: "00000002", first_names: "Prueba", last_names: "Ejemplo", birth_date: null },
    ]);

    await expect(findPatient({ docType: "DNI", docNumber: "00000002" })).resolves.toMatchObject({
      birthDate: null,
      age: null,
      classification: null,
    });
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

  it.each([undefined, null, ""])("rejects a registration with birth date %j (AC-08)", (birthDate) => {
    const result = registerPatientSchema.safeParse({ ...input(), birthDate });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["birthDate"]);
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

describe("listPatients", () => {
  const listed = (n: number, overrides: Record<string, unknown> = {}) => ({
    total: 1,
    page: 1,
    id: `person-${n}`,
    doc_type: "DNI",
    doc_number: `0000000${n}`,
    first_names: `Prueba ${n}`,
    last_names: "Ejemplo",
    birth_date: "1990-05-10",
    ...overrides,
  });

  // Parameters of the single statement: term, document number, name search, words, page.
  const run = async (q: string, page = 1) => {
    sqlMock.mockResolvedValue([{ total: 0, page: 1, id: null }]);
    await listPatients(listPatientsSchema.parse({ q, page }));
    return { text: sqlText(calls()[0]), values: params(calls()[0]) };
  };

  it.each([
    ["00000001", "00000001"],
    ["ab 000 001", "AB000001"],
  ])("searches the term with digits %j only by document (AC-15)", async (q, docNumber) => {
    const { values } = await run(q);

    expect(values).toEqual([q, docNumber, false, q.split(" "), 1]);
  });

  it.each([
    ["ABCDEFGH", "ABCDEFGH"],
    [" abcd efgh ", "ABCDEFGH"],
  ])("searches the term without digits %j by name or document (AC-24)", async (q, docNumber) => {
    const { text, values } = await run(q);

    expect(values.slice(1, 3)).toEqual([docNumber, true]);
    expect(text).toContain("or p.doc_number = $ or ($::boolean and not exists");
  });

  it("requires every word in search_name (AC-15)", async () => {
    const { text, values } = await run("prueba  Dos");

    expect(values[3]).toEqual(["prueba", "Dos"]);
    expect(text).toContain("from unnest($::text[]) as word where p.search_name not like '%' || translate(lower(word),");
  });

  it("lists everyone when the term is empty", async () => {
    const { text, values } = await run("   ");

    expect(values[0]).toBe("");
    expect(text).toContain("where $ = '' or");
  });

  it("escapes %, _ and backslash so they are searched as text (AC-16)", async () => {
    const { text, values } = await run("a%b _c \\d");

    expect(values[3]).toEqual(["a\\%b", "\\_c", "\\\\d"]);
    expect(text).toContain("escape '\\'");
  });

  it("translates the words with the same characters as search_name (AC-23)", async () => {
    const migration = readFileSync(resolve(process.cwd(), "db/migrations/0007_persons_patients.sql"), "utf8");
    const [, from, to] = /translate\(lower\([^)]*\),\s*'([^']+)',\s*'([^']+)'\)/.exec(migration)!;
    const { text } = await run("jose");

    expect(text).toContain(`translate(lower(word), '${from}', '${to}')`);
  });

  it("reads total and page in one statement, ordered, 8 per page", async () => {
    const { text } = await run("", 3);

    expect(calls()).toHaveLength(1);
    expect(isWrite(calls()[0])).toBe(false);
    expect(text).toContain("least($::bigint, greatest(ceil(count(*) / 8.0)::int, 1))::int as page");
    expect(text).toContain("order by last_names, first_names, id limit 8 offset (pg.page - 1) * 8");
    expect(text).toContain("order by f.last_names, f.first_names, f.id");
    expect(text).toContain("birth_date::text");
  });

  it("returns the rows as patients with the total of the search (AC-16)", async () => {
    sqlMock.mockResolvedValue([listed(1, { total: 9 }), listed(2, { total: 9, birth_date: "2020-01-01" })]);

    const result = await listPatients({ q: "", page: 1 });

    expect(result).toMatchObject({ total: 9, page: 1, pageCount: 2 });
    expect(result.rows.map((row) => row.id)).toEqual(["person-1", "person-2"]);
    expect(result.rows[1]).toEqual({
      id: "person-2",
      docType: "DNI",
      docNumber: "00000002",
      firstNames: "Prueba 2",
      lastNames: "Ejemplo",
      birthDate: "2020-01-01",
      age: 6,
      classification: "minor",
    });
  });

  it("lists a patient without a birth date (AC-07)", async () => {
    sqlMock.mockResolvedValue([listed(1, { birth_date: null })]);

    const { rows } = await listPatients({ q: "", page: 1 });

    expect(rows[0]).toMatchObject({ birthDate: null, age: null, classification: null });
  });

  it("returns the last valid page when the requested one is out of range", async () => {
    sqlMock.mockResolvedValue([listed(9, { total: 9, page: 2 })]);

    await expect(listPatients({ q: "", page: 50 })).resolves.toMatchObject({ total: 9, page: 2, pageCount: 2 });
  });

  it("returns an empty page without matches (AC-16)", async () => {
    sqlMock.mockResolvedValue([{ total: 0, page: 1, id: null }]);

    await expect(listPatients({ q: "nadie", page: 1 })).resolves.toEqual({ rows: [], total: 0, page: 1, pageCount: 1 });
  });

  it("propagates database errors", async () => {
    sqlMock.mockRejectedValue(new Error("boom"));

    await expect(listPatients({ q: "", page: 1 })).rejects.toThrow("boom");
  });
});
