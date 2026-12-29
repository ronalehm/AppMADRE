import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, listCatalogServicesMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  listCatalogServicesMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
vi.mock("@/modules/catalog/server", () => ({ listCatalogServices: listCatalogServicesMock }));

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
      code: "consultamenor",
      category: "Consulta psicológica",
      name: "Niños y adolescentes",
      billing: "per_session",
      priceCents: 5000,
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

  it.each(["reception", "admin", "superadmin"] as const)("shows the catalog to %s", async (role) => {
    signedInAs(role);

    render(await ServicesPage());

    expect(screen.getByRole("heading", { level: 1, name: "Servicios" })).toBeTruthy();
    expect(screen.getByText("consultamenor")).toBeTruthy();
  });

  it.each(["user", "psychologist"] as const)("AC-06: redirects %s without reading the catalog", async (role) => {
    signedInAs(role);

    await expect(ServicesPage()).rejects.toThrow("REDIRECT /");
    expect(listCatalogServicesMock).not.toHaveBeenCalled();
  });

  it("redirects without a session and reads nothing", async () => {
    requirePermissionMock.mockRejectedValue(new Error("REDIRECT /sign-in"));

    await expect(ServicesPage()).rejects.toThrow("REDIRECT /sign-in");
    expect(listCatalogServicesMock).not.toHaveBeenCalled();
  });
});
