// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const sqlMock = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => sqlMock }));

import {
  CatalogError,
  createCategory,
  createService,
  listAdmissionCatalog,
  listCatalogChanges,
  listCatalogServices,
  listCategories,
  listManagedServices,
  renameCategory,
  setServiceActive,
  updateService,
} from "./catalog.service";

const row = {
  id: 1,
  number: 1,
  abbreviation: "ConNin",
  category_number: 1,
  category_abbreviation: "Con",
  category: "Consulta psicológica",
  name: "Niños y adolescentes",
  billing: "per_session",
  price: "50.00",
  included_sessions: null,
  scope: null,
};

// Braces matter: Vitest would call a returned mock as a cleanup.
beforeEach(() => {
  sqlMock.mockReset();
});

describe("listCatalogServices", () => {
  it("converts each row to a service with its price in cents", async () => {
    sqlMock.mockResolvedValue([row]);

    await expect(listCatalogServices()).resolves.toEqual([
      {
        id: 1,
        code: "001-ConNin",
        abbreviation: "ConNin",
        categoryCode: "001-Con",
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
    sqlMock.mockResolvedValue([row, { ...row, id: 2, number: 2, abbreviation: "ConAdu" }]);

    const services = await listCatalogServices();

    expect(services.map(({ code }) => code)).toEqual(["001-ConNin", "002-ConAdu"]);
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
    { number: 0 },
    { abbreviation: "connin" },
    { name: "" },
  ])("rejects the whole list on an invalid row: %j", async (invalid) => {
    sqlMock.mockResolvedValue([row, { ...row, ...invalid }]);

    await expect(listCatalogServices()).rejects.toThrow();
  });
});

describe("listAdmissionCatalog", () => {
  const admissionRow = { ...row, admission_route: "consultation", participants: "single" };

  it("RN-02: adds the admission route and participants to the public row", async () => {
    sqlMock.mockResolvedValue([admissionRow]);

    await expect(listAdmissionCatalog()).resolves.toEqual([
      {
        id: 1,
        code: "001-ConNin",
        abbreviation: "ConNin",
        categoryCode: "001-Con",
        category: "Consulta psicológica",
        name: "Niños y adolescentes",
        billing: "per_session",
        priceCents: 5000,
        includedSessions: null,
        scope: null,
        admissionRoute: "consultation",
        participants: "single",
      },
    ]);
  });

  it("RN-01: reads only the active services of the catalog, in catalog order, without writing", async () => {
    sqlMock.mockResolvedValue([]);

    await expect(listAdmissionCatalog()).resolves.toEqual([]);

    expect(sqlMock).toHaveBeenCalledTimes(1);
    expect(queryText()).toContain("category.admission_route");
    expect(queryText()).toContain("service.participants");
    expect(queryText()).toContain("where service.active");
    expect(queryText()).toContain("order by category.sort_order, service.sort_order");
    expect(queryText()).not.toMatch(/\b(insert|update|delete)\b/);
  });

  it.each([{ admission_route: "other" }, { admission_route: null }, { participants: "group" }, { participants: null }])(
    "rejects the whole list on an invalid row: %j",
    async (invalid) => {
      sqlMock.mockResolvedValue([admissionRow, { ...admissionRow, ...invalid }]);

      await expect(listAdmissionCatalog()).rejects.toThrow();
    },
  );
});

describe("0012_admissions.sql", () => {
  const sql = readFileSync(path.join(process.cwd(), "db/migrations/0012_admissions.sql"), "utf8");
  const numbers = (list: string) => list.split(",").map(Number);
  // Number to value, as the updates of one column assign it.
  const assigned = (table: string, column: string) =>
    Object.fromEntries(
      [
        ...sql.matchAll(
          new RegExp(`^update ${table} set ${column} = '(\\w+)' where number (?:=|in) \\(?([\\d, ]+)\\)?;`, "gm"),
        ),
      ].flatMap(([, value, list]) => numbers(list).map((number) => [number, value])),
    );

  it("AC-01: assigns the route of RN-02 to the 8 initial categories", () => {
    expect(assigned("catalog_categories", "admission_route")).toEqual({
      1: "consultation",
      2: "therapeutic",
      3: "therapeutic",
      4: "therapeutic",
      5: "direct",
      6: "online",
      7: "direct",
      8: "direct",
    });
  });

  it("AC-01: marks 3, 7 and 24 as couple and 8 as family, the rest stay single", () => {
    expect(assigned("catalog_services", "participants")).toEqual({ 3: "couple", 7: "couple", 24: "couple", 8: "family" });
    expect(sql).toContain("add column participants text not null default 'single'");
  });

  it("RN-02: a category created later is therapeutic", () => {
    expect(sql).toContain("add column admission_route text not null default 'therapeutic'");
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

describe("0010_catalog_codes.sql", () => {
  const read = (file: string) => readFileSync(path.join(process.cwd(), "db/migrations", file), "utf8");
  const sql = read("0010_catalog_codes.sql");
  const assigned = [...sql.matchAll(/\((\d+), '([A-Za-z]+)', '([^']+)'\)/g)].map(([, number, abbreviation, key]) => ({
    code: `${number.padStart(3, "0")}-${abbreviation}`,
    key,
  }));

  it("AC-01: numbers the 8 categories as in the spec", () => {
    expect(assigned.slice(0, 8).map(({ code }) => code)).toEqual(
      "001-Con 002-Psi 003-Esp 004-Cog 005-Est 006-Onl 007-Otr 008-Int".split(" "),
    );
  });

  it("AC-01: numbers the 32 services in screen order with the spec abbreviations", () => {
    const services = assigned.slice(8);
    const seeded = [...read("0008_catalog_services.sql").matchAll(/\('(\w+)', '[^']+', '[^']+', '(?:per_session|fixed_total)',/g)];

    expect(services.map(({ key }) => key)).toEqual(seeded.map(([, code]) => code));
    expect(services.map(({ code }) => code)).toEqual(
      (
        "001-ConNin 002-ConAdu 003-ConPar 004-PsiInf 005-PsiAdo 006-PsiAdu 007-PsiPar 008-PsiFam " +
        "009-EspCon 010-EspAte 011-EspEmo 012-EspSoc 013-EspCom 014-EspMot 015-EspGru 016-CogNin " +
        "017-CogAdu 018-EstCog 019-EstMot 020-EstLen 021-EstSoc 022-OnlNin 023-OnlAdu 024-OnlPar " +
        "025-OtrPad 026-OtrTal 027-IntNin 028-IntAdu 029-IntAre 030-IntEvo 031-IntCns 032-IntVis"
      ).split(" "),
    );
  });

  it("AC-07: records the history before dropping the old code", () => {
    expect(sql.indexOf("insert into catalog_changes")).toBeGreaterThan(-1);
    expect(sql.lastIndexOf("insert into catalog_changes")).toBeLessThan(sql.indexOf("\nalter table catalog_services drop column code"));
  });
});

const queryText = () => (sqlMock.mock.calls[0][0] as TemplateStringsArray).join("?");
const queryValues = () => sqlMock.mock.calls[0].slice(1);

const input = {
  name: "Psicomotriz",
  categoryId: 5,
  abbreviation: "EstPsi",
  billing: "per_session" as const,
  priceCents: 4550,
  scope: null,
};
const update = { name: input.name, categoryId: 5, abbreviation: input.abbreviation, priceCents: 4550, scope: null };

describe("reading for administration", () => {
  it("RN-02: the public list leaves out deactivated services", async () => {
    sqlMock.mockResolvedValue([]);
    await listCatalogServices();

    expect(queryText()).toContain("where service.active");
  });

  it("lists every service with its id, category and state", async () => {
    sqlMock.mockResolvedValue([{ ...row, id: 7, category_id: 1, active: false }]);

    await expect(listManagedServices()).resolves.toEqual([
      expect.objectContaining({ id: 7, categoryId: 1, active: false, priceCents: 5000 }),
    ]);
    expect(queryText()).not.toContain("where service.active");
  });

  it("lists the categories in order, with their codes", async () => {
    sqlMock.mockResolvedValue([{ id: 1, number: 1, abbreviation: "Con", name: "Consulta psicológica" }]);

    await expect(listCategories()).resolves.toEqual([
      { id: 1, code: "001-Con", abbreviation: "Con", name: "Consulta psicológica" },
    ]);
  });
});

describe("writing", () => {
  const writes = [
    ["createService", () => createService(input, "actor-1")],
    ["updateService", () => updateService(7, update, "actor-1")],
    ["createCategory", () => createCategory({ name: "Nueva", abbreviation: "Nue" }, "actor-1")],
    ["renameCategory", () => renameCategory(1, { name: "Nueva", abbreviation: "Nue" }, "actor-1")],
  ] as const;

  it.each(writes)("RN-09: %s writes the change and its history in one statement", async (_name, write) => {
    sqlMock.mockResolvedValue([{ entity_id: 7 }]);

    await write();

    expect(sqlMock).toHaveBeenCalledTimes(1);
    expect(queryText()).toContain("insert into catalog_changes");
    expect(queryValues()).toContain("actor-1");
  });

  it.each([
    [true, "activate"],
    [false, "deactivate"],
  ])("records setting active to %s as %s", async (active, action) => {
    sqlMock.mockResolvedValue([{ entity_id: 7 }]);

    await setServiceActive(7, active, "actor-1");

    expect(queryValues()).toContain(action);
    expect(queryText()).toContain("insert into catalog_changes");
    // Only a real change of state is written and recorded.
    expect(queryText()).toContain("and active <>");
  });

  it.each([
    ["updateService", () => updateService(99, update, "a")],
    ["renameCategory", () => renameCategory(99, { name: "X", abbreviation: "Xxx" }, "a")],
    ["setServiceActive", () => setServiceActive(99, false, "a")],
  ])("%s fails when the row does not exist", async (_name, write) => {
    sqlMock.mockResolvedValue([]);

    await expect(write()).rejects.toThrow(CatalogError);
  });

  it.each([
    ["createService", () => createService(input, "a")],
    ["createCategory", () => createCategory({ name: "N", abbreviation: "Nnn" }, "a")],
  ])("AC-02: %s takes the number after the highest one, in the same statement", async (_name, write) => {
    sqlMock.mockResolvedValue([{ entity_id: 1 }]);

    await write();

    expect(queryText()).toContain("coalesce(max(number), 0) + 1");
  });

  it.each([
    ["updateService", () => updateService(7, update, "a")],
    ["renameCategory", () => renameCategory(1, { name: "N", abbreviation: "Nnn" }, "a")],
  ])("AC-05: %s writes the abbreviation and never the number", async (_name, write) => {
    sqlMock.mockResolvedValue([{ entity_id: 7 }]);

    await write();

    expect(queryText()).toContain("abbreviation = ?");
    expect(queryText()).not.toMatch(/\bnumber\b/);
  });

  it.each([
    ["23505", "catalog_categories_name_plain_key", "name", "Ya existe una categoría con ese nombre."],
    ["23505", "catalog_categories_name_key", "name", "Ya existe una categoría con ese nombre."],
    ["23503", "catalog_services_category_id_fkey", "categoryId", "Esa categoría no existe."],
  ])("AC-03, AC-04: explains error %s of %s on the field %s", async (code, constraint, field, message) => {
    sqlMock.mockRejectedValue(Object.assign(new Error("db"), { code, constraint }));

    await expect(createService(input, "a")).rejects.toMatchObject({ field, message });
  });

  it("does not translate an unknown database error", async () => {
    const error = Object.assign(new Error("boom"), { code: "XX000" });
    sqlMock.mockRejectedValue(error);

    await expect(createService(input, "a")).rejects.toBe(error);
  });
});

describe("simultaneous creations", () => {
  const collision = (constraint: string) => Object.assign(new Error("db"), { code: "23505", constraint });

  it.each([
    ["createService", "catalog_services_sort_order_key", () => createService(input, "a")],
    ["createService", "catalog_services_number_key", () => createService(input, "a")],
    ["createCategory", "catalog_categories_number_key", () => createCategory({ name: "N", abbreviation: "Nnn" }, "a")],
    ["createCategory", "catalog_categories_sort_order_key", () => createCategory({ name: "N", abbreviation: "Nnn" }, "a")],
  ])("%s retries once when another one took %s", async (_name, constraint, create) => {
    sqlMock.mockRejectedValueOnce(collision(constraint)).mockResolvedValueOnce([{ entity_id: 1 }]);

    await create();

    expect(sqlMock).toHaveBeenCalledTimes(2);
  });

  it("reports the duplicate that the retry finds", async () => {
    sqlMock
      .mockRejectedValueOnce(collision("catalog_services_sort_order_key"))
      .mockRejectedValueOnce(collision("catalog_services_category_id_fkey"));

    await expect(createService(input, "a")).rejects.toMatchObject({ field: "categoryId" });
  });

  it("gives up after the second collision", async () => {
    sqlMock.mockRejectedValue(collision("catalog_services_sort_order_key"));

    await expect(createService(input, "a")).rejects.toThrow("db");
    expect(sqlMock).toHaveBeenCalledTimes(2);
  });
});

describe("listCatalogChanges", () => {
  const changeRow = {
    id: "2",
    changed_at: new Date("2026-07-15T15:00:00Z"),
    action: "update",
    actor_id: "user-1",
    before: { name: "Antes" },
    after: { name: "Ahora" },
    first_name: "Ana",
    last_name: null,
    email: "ana@example.com",
    before_category: null,
    after_category: null,
  };

  it("AC-09: reads the last 50 changes of one record, newest first, without writing", async () => {
    sqlMock.mockResolvedValue([changeRow, { ...changeRow, id: "1" }]);

    const changes = await listCatalogChanges("category", 3);

    expect(changes.map(({ id }) => id)).toEqual([2, 1]);
    expect(sqlMock).toHaveBeenCalledTimes(1);
    expect(queryValues()).toEqual(["category", 3]);
    expect(queryText()).toContain("order by change.changed_at desc, change.id desc");
    expect(queryText()).toContain("limit 50");
    expect(queryText()).not.toMatch(/\b(insert|update|delete)\b/);
  });
});
