import { describe, expect, it } from "vitest";
import type { CatalogService } from "../types/catalog.types";
import { filterServices, formatSoles, PACKAGE_SIZES, packageTotalCents } from "./catalogRules";

const service = (code: string, category: string, name: string): CatalogService => ({
  code,
  category,
  name,
  billing: "per_session",
  priceCents: 5000,
  includedSessions: null,
  scope: null,
});

const services = [
  service("atencion", "Terapias especializadas", "Atención y concentración"),
  service("onlinemenor", "Atención online", "Niños y adolescentes"),
  service("taller", "Otros servicios", "Talleres"),
];

const codes = (query: string) => filterServices(services, query).map(({ code }) => code);

describe("packageTotalCents", () => {
  it("offers only packages of 4, 8, 12 and 24 sessions", () => {
    expect(PACKAGE_SIZES).toEqual([4, 8, 12, 24]);
  });

  it.each([
    [4000, 4, 15200],
    [5000, 8, 36000],
    [5000, 12, 51000],
    [6000, 24, 118080],
    [8000, 24, 157440],
  ] as const)("AC-03: %i cents x %i sessions = %i cents", (priceCents, sessions, total) => {
    expect(packageTotalCents(priceCents, sessions)).toBe(total);
  });
});

describe("formatSoles", () => {
  it.each([
    [5000, "S/ 50.00"],
    [118080, "S/ 1,180.80"],
    [5, "S/ 0.05"],
  ])("formats %i cents as %s", (cents, text) => {
    expect(formatSoles(cents)).toBe(text);
  });
});

describe("filterServices", () => {
  it.each(["atencion", "ATENCIÓN", "  atención "])("AC-05: %j matches name and category", (query) => {
    expect(codes(query)).toEqual(["atencion", "onlinemenor"]);
  });

  it("matches the code", () => {
    expect(codes("onlinem")).toEqual(["onlinemenor"]);
  });

  it("returns every service for an empty query", () => {
    expect(codes("  ")).toEqual(["atencion", "onlinemenor", "taller"]);
  });

  it("returns nothing when nothing matches", () => {
    expect(codes("xyz")).toEqual([]);
  });
});
