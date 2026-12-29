// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const sqlMock = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import { listCatalogServices } from "./catalog.service";

const row = {
  code: "consultamenor",
  category: "Consulta psicológica",
  name: "Niños y adolescentes",
  billing: "per_session",
  price: "50.00",
  included_sessions: null,
  scope: null,
};

beforeEach(() => sqlMock.mockReset());

describe("listCatalogServices", () => {
  it("converts each row to a service with its price in cents", async () => {
    sqlMock.mockResolvedValue([row]);

    await expect(listCatalogServices()).resolves.toEqual([
      {
        code: "consultamenor",
        category: "Consulta psicológica",
        name: "Niños y adolescentes",
        billing: "per_session",
        priceCents: 5000,
        includedSessions: null,
        scope: null,
      },
    ]);
  });

  it("orders by category and then by service, keeping the order returned", async () => {
    sqlMock.mockResolvedValue([row, { ...row, code: "consultaadulto" }]);

    const services = await listCatalogServices();

    expect(services.map(({ code }) => code)).toEqual(["consultamenor", "consultaadulto"]);
    const query = (sqlMock.mock.calls[0][0] as TemplateStringsArray).join("");
    expect(query).toMatch(/order by category\.sort_order, service\.sort_order/);
  });

  it("returns an empty list when there are no services", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(listCatalogServices()).resolves.toEqual([]);
  });

  it.each([
    { price: "0.00" },
    { price: null },
    { billing: "monthly" },
    { code: "Consulta 1" },
    { name: "" },
  ])("rejects the whole list on an invalid row: %j", async (invalid) => {
    sqlMock.mockResolvedValue([row, { ...row, ...invalid }]);

    await expect(listCatalogServices()).rejects.toThrow();
  });
});

describe("0008_catalog_services.sql", () => {
  const sql = readFileSync(path.join(process.cwd(), "db/migrations/0008_catalog_services.sql"), "utf8");
  const seed = [
    ...sql.matchAll(/\('(\w+)', '([^']+)', '[^']+', '(per_session|fixed_total)', ([\d.]+),/g),
  ].map(([, code, category, billing, price]) => ({ code, category, billing, price: Number(price) }));

  // Price list 09, sections 2 and 5.
  const perSession: Record<number, string> = {
    40: "estimulacioncognitiva estimulacionmotriz estimulacionlenguaje estimulacionemocional onlinemenor taller",
    50: "consultamenor psicoinfantil psicoadolescente conducta atencion emocional sociales comunicativas psicomotriz grupal cognitivomenor onlineadulto",
    60: "consultaadulto psicoadulto cognitivoadulto onlinepareja orientapadres",
    70: "consultapareja psicopareja",
    80: "psicofamilia",
  };
  const fixedTotal = {
    integralmenor: 500,
    integraladulto: 500,
    integralarea: 250,
    informeevolutivo: 350,
    constancia: 50,
    visitacolegio: 70,
  };

  const prices = (billing: string) =>
    Object.fromEntries(seed.filter((s) => s.billing === billing).map((s) => [s.code, s.price]));

  it("AC-01: loads 32 unique codes in 8 categories", () => {
    expect(seed).toHaveLength(32);
    expect(new Set(seed.map(({ code }) => code)).size).toBe(32);
    expect(new Set(seed.map(({ category }) => category)).size).toBe(8);
  });

  it("AC-01: loads the 26 per-session prices", () => {
    const expected = Object.fromEntries(
      Object.entries(perSession).flatMap(([price, codes]) =>
        codes.split(" ").map((code) => [code, Number(price)]),
      ),
    );

    expect(Object.keys(expected)).toHaveLength(26);
    expect(prices("per_session")).toEqual(expected);
  });

  it("AC-01: loads the 6 fixed totals", () => {
    expect(prices("fixed_total")).toEqual(fixedTotal);
  });
});
