import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, listCatalogServicesMock, listManagedServicesMock, listCategoriesMock } = vi.hoisted(
  () => ({
    requirePermissionMock: vi.fn(),
    listCatalogServicesMock: vi.fn(),
    listManagedServicesMock: vi.fn(),
    listCategoriesMock: vi.fn(),
  }),
);

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
vi.mock("@/modules/catalog/server", () => ({
  listCatalogServices: listCatalogServicesMock,
  listManagedServices: listManagedServicesMock,
  listCategories: listCategoriesMock,
}));
// The view's controls import the actions; they are not invoked here.
vi.mock("../../../modules/catalog/actions/catalog.actions", () => ({}));

import { can, type Permission, type Role } from "@/lib/roles";

import ServicesPage from "./page";

// Applies the real permission matrix, redirecting like requirePermission does.
function signedInAs(role: Role) {
  requirePermissionMock.mockImplementation(async (permission: Permission) => {
    if (!can(role, permission)) throw new Error("REDIRECT /");
    return { role, isPsychologist: false };
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  listCatalogServicesMock.mockResolvedValue([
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
  listCategoriesMock.mockResolvedValue([{ id: 1, name: "Consulta psicológica", abbreviation: "Con", code: "001-Con" }]);
  listManagedServicesMock.mockResolvedValue([
    {
      id: 7,
      categoryId: 1,
      active: false,
      code: "033-ConAnt",
      abbreviation: "ConAnt",
      categoryCode: "001-Con",
      category: "Consulta psicológica",
      name: "Antiguo",
      billing: "per_session",
      priceCents: 3000,
      includedSessions: null,
      scope: null,
    },
  ]);
  signedInAs("reception");
});

afterEach(cleanup);

describe("ServicesPage", () => {
  it("requires catalog:read", async () => {
    await ServicesPage();

    expect(requirePermissionMock).toHaveBeenCalledWith("catalog:read");
  });

  it("AC-02: shows reception only the offered services, without editing", async () => {
    render(await ServicesPage());

    expect(screen.getByRole("heading", { level: 1, name: "Servicios" })).toBeTruthy();
    expect(screen.getByText("001-ConNin")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Nuevo servicio" })).toBeNull();
    expect(listManagedServicesMock).not.toHaveBeenCalled();
  });

  it.each(["admin", "superadmin"] as const)("AC-02: lets %s administer, deactivated included", async (role) => {
    signedInAs(role);

    render(await ServicesPage());

    expect(screen.getByText("033-ConAnt")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Nuevo servicio" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Activar Antiguo" })).toBeTruthy();
    expect(listCatalogServicesMock).not.toHaveBeenCalled();
  });

  it.each(["user", "psychologist"] as const)("AC-06: redirects %s without reading the catalog", async (role) => {
    signedInAs(role);

    await expect(ServicesPage()).rejects.toThrow("REDIRECT /");
    expect(listCatalogServicesMock).not.toHaveBeenCalled();
    expect(listManagedServicesMock).not.toHaveBeenCalled();
  });

  it("redirects without a session and reads nothing", async () => {
    requirePermissionMock.mockRejectedValue(new Error("REDIRECT /sign-in"));

    await expect(ServicesPage()).rejects.toThrow("REDIRECT /sign-in");
    expect(listCatalogServicesMock).not.toHaveBeenCalled();
  });
});
