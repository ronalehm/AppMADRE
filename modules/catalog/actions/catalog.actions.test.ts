// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getActor: vi.fn(),
  revalidatePath: vi.fn(),
  createService: vi.fn(),
  updateService: vi.fn(),
  setServiceActive: vi.fn(),
  createCategory: vi.fn(),
  renameCategory: vi.fn(),
  listCatalogChanges: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ getActor: mocks.getActor }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
// Real CatalogError (instanceof must hold), mocked writes; real `can` and schemas.
vi.mock("../services/catalog.service", async (importOriginal) => ({
  CatalogError: (await importOriginal<typeof import("../services/catalog.service")>()).CatalogError,
  createService: mocks.createService,
  updateService: mocks.updateService,
  setServiceActive: mocks.setServiceActive,
  createCategory: mocks.createCategory,
  renameCategory: mocks.renameCategory,
  listCatalogChanges: mocks.listCatalogChanges,
}));

import { CatalogError } from "../services/catalog.service";
import {
  createCategoryAction,
  createServiceAction,
  getCatalogHistoryAction,
  renameCategoryAction,
  setServiceActiveAction,
  updateServiceAction,
} from "./catalog.actions";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";
const service = { name: "Nuevo", categoryId: 1, abbreviation: "ConNue", billing: "per_session", priceCents: 5000, scope: null };
const update = { name: "Nuevo", categoryId: 1, abbreviation: "ConNue", priceCents: 5000, scope: null };

const writes = [mocks.createService, mocks.updateService, mocks.setServiceActive, mocks.createCategory, mocks.renameCategory];

const actions = [
  ["createServiceAction", () => createServiceAction(service), mocks.createService, [service, "actor-1"]],
  ["updateServiceAction", () => updateServiceAction({ id: 7, data: update }), mocks.updateService, [7, update, "actor-1"]],
  ["setServiceActiveAction", () => setServiceActiveAction({ id: 7, active: false }), mocks.setServiceActive, [7, false, "actor-1"]],
  ["createCategoryAction", () => createCategoryAction({ name: "Nueva", abbreviation: "Nue" }), mocks.createCategory, [{ name: "Nueva", abbreviation: "Nue" }, "actor-1"]],
  ["renameCategoryAction", () => renameCategoryAction({ id: 2, data: { name: "Otra", abbreviation: "Otr" } }), mocks.renameCategory, [2, { name: "Otra", abbreviation: "Otr" }, "actor-1"]],
] as const;

beforeEach(() => {
  vi.clearAllMocks();
  for (const write of writes) write.mockReset();
  mocks.getActor.mockResolvedValue({ id: "actor-1", role: "admin", isPsychologist: false });
});

describe.each(actions)("%s", (_name, run, write, args) => {
  it.each(["admin", "superadmin"] as const)("writes and refreshes the screen for %s", async (role) => {
    mocks.getActor.mockResolvedValue({ id: "actor-1", role, isPsychologist: false });

    await expect(run()).resolves.toEqual({ ok: true });
    expect(write).toHaveBeenCalledWith(...args);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard/services");
  });

  it.each(["reception", "psychologist", "user"] as const)("AC-01: rejects %s without writing", async (role) => {
    mocks.getActor.mockResolvedValue({ id: "actor-1", role, isPsychologist: true });

    await expect(run()).resolves.toEqual({ ok: false, error: GENERIC });
    for (const other of writes) expect(other).not.toHaveBeenCalled();
  });

  it("AC-01: rejects a caller without a session", async () => {
    mocks.getActor.mockResolvedValue(null);

    await expect(run()).resolves.toEqual({ ok: false, error: GENERIC });
    for (const other of writes) expect(other).not.toHaveBeenCalled();
  });
});

describe("errors", () => {
  it.each([
    [{ name: " " }, "name", "Escribe el nombre."],
    [{ abbreviation: "Con" }, "abbreviation", "Usa 6 letras, sin tildes ni ñ."],
    [{ priceCents: 0 }, "priceCents", "El precio debe ser mayor que cero."],
    [{ categoryId: 0 }, "categoryId", "Elige una categoría."],
  ])("AC-03: points at the invalid field for %j", async (invalid, field, error) => {
    await expect(createServiceAction({ ...service, ...invalid })).resolves.toEqual({ ok: false, field, error });
    expect(mocks.createService).not.toHaveBeenCalled();
  });

  it.each([
    [{ priceCents: 10_000_000_000 }, "priceCents", "El precio es demasiado alto."],
    [{ name: "a".repeat(121) }, "name", "El texto es demasiado largo."],
  ])("says why an oversized value is rejected", async (oversized, field, error) => {
    await expect(createServiceAction({ ...service, ...oversized })).resolves.toEqual({ ok: false, field, error });
  });

  it("AC-03: asks a category for three letters and writes nothing", async () => {
    await expect(createCategoryAction({ name: "Nueva", abbreviation: "Nueva" })).resolves.toEqual({
      ok: false,
      field: "abbreviation",
      error: "Usa 3 letras, sin tildes ni ñ.",
    });
    expect(mocks.createCategory).not.toHaveBeenCalled();
  });

  it("rejects an extra key around an edit without writing", async () => {
    await expect(setServiceActiveAction({ id: 7, active: true, extra: 1 })).resolves.toEqual({
      ok: false,
      error: GENERIC,
    });
    expect(mocks.setServiceActive).not.toHaveBeenCalled();
  });

  it("points at the field of a nested edit", async () => {
    await expect(updateServiceAction({ id: 7, data: { ...update, priceCents: -1 } })).resolves.toMatchObject({
      field: "priceCents",
    });
  });

  it("gives the generic message for input the form cannot produce", async () => {
    await expect(updateServiceAction({ id: 7, data: service })).resolves.toEqual({ ok: false, error: GENERIC });
  });

  it("passes on an error the user can fix", async () => {
    mocks.createService.mockRejectedValue(new CatalogError("Esa categoría no existe.", "categoryId"));

    await expect(createServiceAction(service)).resolves.toEqual({
      ok: false,
      field: "categoryId",
      error: "Esa categoría no existe.",
    });
  });

  it("hides the detail of any other failure and logs only its code", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.createService.mockRejectedValue(Object.assign(new Error("secret detail"), { code: "XX000" }));

    await expect(createServiceAction(service)).resolves.toEqual({ ok: false, error: GENERIC });
    expect(log).toHaveBeenCalledWith("createServiceAction failed", { code: "XX000" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    log.mockRestore();
  });
});

describe("getCatalogHistoryAction", () => {
  const request = { entity: "service", id: 7 };
  const changes = [{ id: 1, at: "2026-07-15T15:00:00.000Z", actor: "Ana", action: "update", fields: [] }];

  beforeEach(() => {
    mocks.listCatalogChanges.mockReset().mockResolvedValue(changes);
  });

  it.each(["admin", "superadmin"] as const)("AC-09: returns the changes to %s without writing", async (role) => {
    mocks.getActor.mockResolvedValue({ id: "actor-1", role, isPsychologist: false });

    await expect(getCatalogHistoryAction(request)).resolves.toEqual({ ok: true, changes });
    expect(mocks.listCatalogChanges).toHaveBeenCalledWith("service", 7);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    for (const write of writes) expect(write).not.toHaveBeenCalled();
  });

  it.each(["reception", "psychologist", "user", null] as const)("AC-09: refuses to read for %s", async (role) => {
    mocks.getActor.mockResolvedValue(role && { id: "actor-1", role, isPsychologist: true });

    await expect(getCatalogHistoryAction(request)).resolves.toEqual({ ok: false, error: GENERIC });
    expect(mocks.listCatalogChanges).not.toHaveBeenCalled();
  });

  it.each([{ entity: "user", id: 1 }, { entity: "service", id: 0 }, { ...request, extra: 1 }])(
    "rejects %j without reading",
    async (input) => {
      await expect(getCatalogHistoryAction(input)).resolves.toEqual({ ok: false, error: GENERIC });
      expect(mocks.listCatalogChanges).not.toHaveBeenCalled();
    },
  );

  it("hides the detail of a failure and logs only its code", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.listCatalogChanges.mockRejectedValue(Object.assign(new Error("secret"), { code: "XX000" }));

    await expect(getCatalogHistoryAction(request)).resolves.toEqual({ ok: false, error: GENERIC });
    expect(log).toHaveBeenCalledWith("getCatalogHistoryAction failed", { code: "XX000" });
    log.mockRestore();
  });
});
