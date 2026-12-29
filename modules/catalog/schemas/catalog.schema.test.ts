import { describe, expect, it } from "vitest";
import {
  categoryInputSchema,
  serviceInputSchema,
  serviceUpdateSchema,
  suggestServiceCode,
} from "./catalog.schema";

const service = {
  name: "Psicomotriz",
  categoryId: 5,
  code: "psicomotriz",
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
    { code: "" },
    { code: "Psicomotriz" },
    { code: "psico motriz" },
    { code: "atención" },
    { code: "codigo2" },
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
    expect(categoryInputSchema.parse({ name: " Estimulación " })).toEqual({ name: "Estimulación" });
  });

  it.each([{ name: "  " }, { name: "A", sortOrder: 1 }])("rejects %j", (invalid) => {
    expect(categoryInputSchema.safeParse(invalid).success).toBe(false);
  });
});

describe("suggestServiceCode", () => {
  const suggest = (name: string, taken: string[] = []) => suggestServiceCode(name, "Estimulación", taken);

  it("joins the name in lowercase without accents, spaces or digits", () => {
    expect(suggest("Atención y Concentración 2")).toBe("atencionyconcentracion");
  });

  it("AC-07: adds the category when the code is taken", () => {
    expect(suggest("Psicomotriz", ["psicomotriz"])).toBe("psicomotrizestimulacion");
  });

  it("AC-07: adds letters when that is taken too", () => {
    expect(suggest("Psicomotriz", ["psicomotriz", "psicomotrizestimulacion"])).toBe(
      "psicomotrizestimulacionb",
    );
    expect(
      suggest("Psicomotriz", ["psicomotriz", "psicomotrizestimulacion", "psicomotrizestimulacionb"]),
    ).toBe("psicomotrizestimulacionc");
  });

  it("keeps going after the letter z", () => {
    const base = "psicomotrizestimulacion";
    const taken = ["psicomotriz", base, ..."bcdefghijklmnopqrstuvwxyz"].map((value) =>
      value.length === 1 ? base + value : value,
    );

    expect(taken).not.toContain(suggest("Psicomotriz", taken));
  });

  it("always proposes a valid code, even for a name without letters", () => {
    expect(suggest("123")).toBe("servicio");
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

describe("text and code limits", () => {
  it("stores a decomposed accent composed, so duplicates are caught", () => {
    expect(categoryInputSchema.parse({ name: "Estimulacio\u0301n" }).name).toBe("Estimulaci\u00f3n");
  });

  it("proposes a valid code for a very long taken name", () => {
    const name = "a".repeat(120);
    const first = suggestServiceCode(name, "b".repeat(40), []);
    const second = suggestServiceCode(name, "b".repeat(40), [first]);

    expect(second).not.toBe(first);
    for (const code of [first, second]) {
      expect(serviceInputSchema.shape.code.safeParse(code).success).toBe(true);
    }
  });
});
