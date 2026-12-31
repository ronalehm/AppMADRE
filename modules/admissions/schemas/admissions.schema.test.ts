import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ADMISSION_OUTCOMES,
  ADMISSION_ROUTES,
  admissionContextSchema,
  admissionSchema,
  PARTICIPANTS,
} from "./admissions.schema";

const ID = "3f2b8c1e-9a4d-4e7b-8f21-5c6d7e8f9a0b";

const therapy = {
  activeTreatment: true,
  lastAttention: { known: true, date: "2026-05-10" },
  hasSupport: true,
  supportReference: "Informe de referencia",
  indicationValid: true,
};

const input = {
  requestId: ID,
  patientIds: [ID],
  serviceId: 5,
  isTherapy: null,
  reason: "Motivo de la atención",
  therapy: null,
  consultation: null,
};

function errorPaths(value: unknown) {
  const result = admissionSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("admissionSchema", () => {
  it("accepts a direct admission and one with therapy and consultation", () => {
    expect(admissionSchema.parse(input)).toEqual(input);
    const full = { ...input, reason: null, therapy, consultation: { accepted: true, serviceId: 1, reason: "Evaluar" } };
    expect(admissionSchema.parse(full)).toEqual(full);
  });

  it.each([
    ["root", { ...input, outcome: "enabled" }],
    ["previouslyRegistered", { ...input, previouslyRegistered: true }],
    ["therapy", { ...input, therapy: { ...therapy, enabled: true } }],
    ["last attention", { ...input, therapy: { ...therapy, lastAttention: { known: false, date: "2026-05-10" } } }],
    ["consultation", { ...input, consultation: { accepted: false, serviceId: 1 } }],
  ])("rejects an extra key in %s", (_, value) => {
    expect(admissionSchema.safeParse(value).success).toBe(false);
  });

  it.each([[[]], [[ID, ID]], [["not-a-uuid"]]])("requires exactly one patient id: %j", (patientIds) => {
    expect(admissionSchema.safeParse({ ...input, patientIds }).success).toBe(false);
  });

  it.each([0, -1, 1.5, 2_147_483_648, "5"])("rejects the service id %j", (serviceId) => {
    expect(errorPaths({ ...input, serviceId })).toEqual(["serviceId"]);
  });

  const textCases: [string, (text: string) => unknown, string][] = [
    ["reason", (reason) => ({ ...input, reason }), "reason"],
    ["support reference", (supportReference) => ({ ...input, therapy: { ...therapy, supportReference } }), "therapy.supportReference"],
    ["consultation reason", (reason) => ({ ...input, consultation: { accepted: true, serviceId: 1, reason } }), "consultation.reason"],
  ];

  it.each(textCases)("limits the %s to 1..500 characters after trimming", (_, build, path) => {
    expect(errorPaths(build(""))).toEqual([path]);
    expect(errorPaths(build("   "))).toEqual([path]);
    expect(errorPaths(build("a".repeat(500)))).toEqual([]);
    expect(errorPaths(build(` ${"a".repeat(500)} `))).toEqual([]);
    expect(errorPaths(build("a".repeat(501)))).toEqual([path]);
  });

  it("trims the texts", () => {
    expect(admissionSchema.parse({ ...input, reason: "  dolor  " }).reason).toBe("dolor");
  });

  it("requires the reference and the validity of the indication when there is support", () => {
    const value = { ...input, therapy: { ...therapy, supportReference: null, indicationValid: null } };
    expect(errorPaths(value)).toEqual(["therapy.supportReference", "therapy.indicationValid"]);
  });

  it("rejects a reference or a validity without support", () => {
    const value = { ...input, therapy: { ...therapy, hasSupport: false } };
    expect(errorPaths(value)).toEqual(["therapy.supportReference", "therapy.indicationValid"]);
    const clean = { ...therapy, hasSupport: false, supportReference: null, indicationValid: null };
    expect(errorPaths({ ...input, therapy: clean })).toEqual([]);
  });

  it.each(["1899-12-31", "2027-02-29", "10/05/2026"])("rejects the last attention date %s", (date) => {
    const value = { ...input, therapy: { ...therapy, lastAttention: { known: true, date } } };
    expect(errorPaths(value)).toEqual(["therapy.lastAttention.date"]);
  });

  it("accepts 1900-01-01 and an unknown last attention", () => {
    for (const lastAttention of [{ known: true, date: "1900-01-01" }, { known: false }]) {
      expect(errorPaths({ ...input, therapy: { ...therapy, lastAttention } })).toEqual([]);
    }
  });
});

describe("admissionContextSchema", () => {
  it("is strict and takes exactly one patient", () => {
    expect(admissionContextSchema.safeParse({ patientIds: [ID] }).success).toBe(true);
    expect(admissionContextSchema.safeParse({ patientIds: [] }).success).toBe(false);
    expect(admissionContextSchema.safeParse({ patientIds: [ID], previouslyRegistered: true }).success).toBe(false);
  });
});

describe("migration 0012", () => {
  const sql = readFileSync(resolve(process.cwd(), "db/migrations/0012_admissions.sql"), "utf8");
  const list = (values: readonly string[]) => values.map((value) => `'${value}'`).join(", ");

  it("uses the same values as the contracts", () => {
    expect(sql).toContain(`admission_route in (${list(ADMISSION_ROUTES)})`);
    expect(sql).toContain(`participants in (${list(PARTICIPANTS)})`);
    expect(sql).toContain(`outcome in (${list(ADMISSION_OUTCOMES)})`);
  });

  it("uses the same text limits as the schema", () => {
    expect(sql).toContain("char_length(support_reference) <= 500");
    expect(sql).toContain("char_length(reason) <= 500");
    expect(sql).toContain("date '1900-01-01'");
  });
});
