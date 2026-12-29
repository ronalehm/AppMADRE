import { describe, expect, it } from "vitest";
import {
  categoryInputSchema,
  changeRowSchema,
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

describe("changeRowSchema", () => {
  const stored = {
    id: 1,
    name: "Psicomotriz",
    category_id: 5,
    number: 19,
    abbreviation: "EstMot",
    billing: "per_session",
    price: 40,
    included_sessions: null,
    scope: null,
    sort_order: 19,
    active: true,
    search_terms: [],
  };
  const row = {
    id: "9",
    changed_at: new Date("2026-07-15T03:30:00Z"),
    action: "update",
    actor_id: "user-1",
    before: stored,
    after: { ...stored, price: 45.5 },
    first_name: "Ana",
    last_name: "Ríos",
    email: "ana@example.com",
    before_category: "Estimulación",
    after_category: "Estimulación",
  };
  const parse = (over: object = {}) => changeRowSchema.parse({ ...row, ...over });

  it("RN-10: reports who, when, what and only the data that changed", () => {
    expect(parse()).toEqual({
      id: 9,
      at: "2026-07-15T03:30:00.000Z",
      actor: "Ana Ríos",
      action: "update",
      fields: [{ label: "Precio", before: "S/ 40.00", after: "S/ 45.50" }],
    });
  });

  it("shows every datum of a new service, without ids or order", () => {
    const { fields } = parse({
      action: "create",
      before: null,
      before_category: null,
      after: { ...stored, billing: "fixed_total", scope: "6 sesiones", active: false },
    });

    expect(fields).toEqual(
      [
        ["Nombre", "Psicomotriz"],
        ["Categoría", "Estimulación"],
        ["Código", "019-EstMot"],
        ["Precio", "S/ 40.00"],
        ["Incluye", "6 sesiones"],
        ["Tipo de cobro", "Precio total"],
        ["Estado", "Desactivado"],
      ].map(([label, after]) => ({ label, before: null, after })),
    );
  });

  it("shows the old text code next to the new one", () => {
    const { number, abbreviation, ...old } = stored;
    const { fields, actor } = parse({
      actor_id: "migration-0010",
      first_name: null,
      last_name: null,
      email: null,
      before: { ...old, code: "estimulacionmotriz" },
      after: { ...old, number, abbreviation },
    });

    expect(actor).toBe("Sistema");
    expect(fields).toEqual([{ label: "Código", before: "estimulacionmotriz", after: "019-EstMot" }]);
  });

  it.each([
    [{ first_name: "Ana", last_name: null }, "Ana"],
    [{ first_name: null, last_name: null }, "ana@example.com"],
    [{ first_name: null, last_name: null, email: null }, "Usuario eliminado"],
  ])("names the person from %j", (person, actor) => {
    expect(parse(person).actor).toBe(actor);
  });

  it("shows the change of state", () => {
    expect(parse({ action: "activate", before: { ...stored, active: false }, after: stored }).fields).toEqual([
      { label: "Estado", before: "Desactivado", after: "Activo" },
    ]);
  });
});
