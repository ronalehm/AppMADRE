import { describe, expect, it } from "vitest";
import {
  categoryInputSchema,
  serviceInputSchema,
  categoryRowSchema,
  serviceUpdateSchema,
  suggestAbbreviation,
} from "./catalog.schema";

const service = {
  name: "Psicomotriz",
  categoryId: 5,
  abbreviation: "EstPsi",
  billing: "per_session",
  priceCents: 4000,
  scope: null,
};

describe("serviceInputSchema", () => {
  it("accepts a service and trims its texts", () => {
    expect(serviceInputSchema.parse({ ...service, name: "  Psicomotriz ", scope: "  " })).toEqual(service);
  });

  it.each([
    { name: "   " },
    { abbreviation: "" },
    { priceCents: 0 },
    { priceCents: -100 },
    { priceCents: 10.5 },
    { priceCents: 10_000_000_000 },
    { billing: "monthly" },
    { categoryId: 0 },
    { active: false },
  ])("AC-03: rejects %j", (invalid) => {
    expect(serviceInputSchema.safeParse({ ...service, ...invalid }).success).toBe(false);
  });
});

describe("categoryInputSchema", () => {
  it("trims the name", () => {
    expect(categoryInputSchema.parse({ name: " Estimulación ", abbreviation: "Est" })).toEqual({
      name: "Estimulación",
      abbreviation: "Est",
    });
  });

  it.each([{ name: "  " }, { name: "A", sortOrder: 1 }, { name: "A", abbreviation: undefined }])("rejects %j", (invalid) => {
    expect(categoryInputSchema.safeParse({ abbreviation: "Abc", ...invalid }).success).toBe(false);
  });
});

describe("abbreviations", () => {
  const withAbbreviation = (abbreviation: string) => serviceInputSchema.safeParse({ ...service, abbreviation });

  it.each(["conabc", "CONABC", " cOnAbC "])("AC-04: stores %j as ConAbc", (typed) => {
    expect(withAbbreviation(typed).data?.abbreviation).toBe("ConAbc");
  });

  it.each(["", "Con", "ConAbcd", "ConAb1", "ConAb ", "Con Abc", "Ni\u00f1Abc", "Ate\u00e9Ab"])(
    "AC-03: rejects %j on a service",
    (typed) => {
      expect(withAbbreviation(typed).success).toBe(false);
    },
  );

  it("AC-03: a category takes exactly three letters", () => {
    expect(categoryInputSchema.parse({ name: "A", abbreviation: "cON" }).abbreviation).toBe("Con");
    for (const abbreviation of ["Co", "ConA", "C\u00f3n"]) {
      expect(categoryInputSchema.safeParse({ name: "A", abbreviation }).success).toBe(false);
    }
  });

  it.each([
    ["Lectura", "Lec"],
    ["Ni\u00f1os y adolescentes", "Nin"],
    ["\u00c1rea 2", "Are"],
    ["  de lenguaje", "Del"],
    ["123", ""],
  ])("AC-04: proposes from %j the letters %j", (name, letters) => {
    expect(suggestAbbreviation(name)).toBe(letters);
  });
});

describe("rows", () => {
  it("RN-01: composes the code with three digits, or as many as the number needs", () => {
    const row = { id: 1, name: "Consulta", abbreviation: "Con" };

    expect(categoryRowSchema.parse({ ...row, number: 1 }).code).toBe("001-Con");
    expect(categoryRowSchema.parse({ ...row, number: 1000 }).code).toBe("1000-Con");
  });
});

describe("serviceUpdateSchema", () => {
  const { billing, ...update } = service;

  it("accepts a service without its billing type", () => {
    expect(serviceUpdateSchema.parse(update)).toEqual(update);
  });

  it("rejects a change of billing type", () => {
    expect(serviceUpdateSchema.safeParse({ ...update, billing }).success).toBe(false);
  });
});

describe("text limits", () => {
  it("stores a decomposed accent composed, so duplicates are caught", () => {
    expect(categoryInputSchema.parse({ name: "Estimulacio\u0301n", abbreviation: "Est" }).name).toBe("Estimulaci\u00f3n");
  });
});
