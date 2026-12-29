import { describe, expect, it } from "vitest";
import type { CatalogService } from "../types/catalog.types";
import { filterServices, formatSoles, PACKAGE_SIZES, packageTotalCents } from "./catalogRules";

const service = (code: string, category: string, name: string, id = 1): CatalogService => ({
  id,
  code,
  abbreviation: code.split("-")[1] ?? "",
  categoryCode: "001-Con",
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

  it.each(["019", "estmot", "019-estmot", "019-EstMot"])("AC-06: %j finds 019-EstMot by its code", (query) => {
    const coded = [service("018-EstCog", "Estimulación", "Cognitiva"), service("019-EstMot", "Estimulación", "Psicomotriz")];

    expect(filterServices(coded, query).map(({ code }) => code)).toEqual(["019-EstMot"]);
  });

  it("returns every service for an empty query", () => {
    expect(codes("  ")).toEqual(["atencion", "onlinemenor", "taller"]);
  });

  it("returns nothing when nothing matches", () => {
    expect(codes("xyz")).toEqual([]);
  });
});

describe("filterServices with several words and typos", () => {
  it.each(["ninos online", "online ninos", "atencion   NIÑOS"])(
    "%j matches words in any order across name and category",
    (query) => {
      expect(codes(query)).toEqual(["onlinemenor"]);
    },
  );

  it("requires every word to match", () => {
    expect(codes("talleres online")).toEqual([]);
  });

  it.each([
    ["taleres", ["taller"]],
    ["concentrasion", ["atencion"]],
    ["terapais especializadas", ["atencion"]],
    ["onlin ninos", ["onlinemenor"]],
  ])("tolerates the typo in %j", (query, expected) => {
    expect(codes(query)).toEqual(expected);
  });

  it("does not guess words shorter than four letters", () => {
    expect(codes("tal")).toEqual(["taller"]);
    expect(codes("tol")).toEqual([]);
  });

  it("ignores near matches when there are exact ones", () => {
    const similar = [service("a", "Uno", "Pareja"), service("b", "Dos", "Parejo")];

    expect(filterServices(similar, "pareja").map(({ code }) => code)).toEqual(["a"]);
  });
});

describe("filterServices with codes", () => {
  const coded = [service("014-EspMot", "Terapias especializadas", "Psicomotriz")];

  it("never guesses a code: a dictated one must not bring another service", () => {
    expect(filterServices(coded, "019-estmot")).toEqual([]);
  });
});
