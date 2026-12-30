import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, listAdmissionCatalogMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  listAdmissionCatalogMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
vi.mock("@/modules/catalog/server", () => ({ listAdmissionCatalog: listAdmissionCatalogMock }));
// Only the pure search: the public API also carries the catalog screen and its actions.
vi.mock("@/modules/catalog", () => vi.importActual("@/modules/catalog/utils/catalogRules"));
vi.mock("@/modules/patients/actions/patients.actions", () => ({
  findPatientAction: vi.fn(),
  registerPatientAction: vi.fn(),
}));
vi.mock("@/modules/admissions/actions/admissions.actions", () => ({
  getAdmissionContextAction: vi.fn(),
  registerAdmissionAction: vi.fn(),
}));

import NewAttentionPage from "./page";

const actor = { id: "row-1", clerkUserId: "user_123", email: "ana@example.com", role: "reception" };

beforeEach(() => {
  vi.clearAllMocks();
  requirePermissionMock.mockResolvedValue(actor);
  listAdmissionCatalogMock.mockResolvedValue([]);
});

afterEach(cleanup);

describe("NewAttentionPage", () => {
  it("AC-12: requires patients:manage and then reads the admission catalog", async () => {
    await NewAttentionPage();
    expect(requirePermissionMock).toHaveBeenCalledWith("patients:manage");
    expect(listAdmissionCatalogMock).toHaveBeenCalledTimes(1);
  });

  it("passes the services and the session email to the screen", async () => {
    const services = [{ id: 1 }];
    listAdmissionCatalogMock.mockResolvedValue(services);

    const element = await NewAttentionPage();

    expect(element.props).toEqual({ services, actorEmail: actor.email });
  });

  it("renders the patient identification with a single title", async () => {
    render(await NewAttentionPage());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Nueva atención" })).toBeTruthy();
    expect(screen.getByLabelText("Número de documento")).toBeTruthy();
  });

  it.each([
    ["without a session", "/sign-in"],
    ["without patients:manage or active access", "/"],
  ])("AC-12: %s reads nothing and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(NewAttentionPage()).rejects.toThrow(`REDIRECT ${url}`);
    expect(listAdmissionCatalogMock).not.toHaveBeenCalled();
  });
});
