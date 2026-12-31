import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, listPatientsMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  listPatientsMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
vi.mock("@/modules/patients/server", () => ({ listPatients: listPatientsMock }));
vi.mock("@/modules/patients/actions/patients.actions", () => ({
  findPatientAction: vi.fn(),
  registerPatientAction: vi.fn(),
  listPatientsAction: vi.fn(),
  getPatientScheduleAction: vi.fn(),
  completeBirthDateAction: vi.fn(),
}));

import PatientsPage from "./page";

const actor = { id: "row-1", clerkUserId: "user_123", email: "ana@example.com", role: "reception" };
const patient = {
  id: "person-1",
  docType: "DNI",
  docNumber: "00000002",
  firstNames: "Prueba Dos",
  lastNames: "Ejemplo",
  birthDate: "1990-01-01",
  age: 36,
  classification: "adult",
  packages: [{ id: "package-1", billing: "package", totalSessions: 8, used: 3, therapies: ["LENGUAJE"] }],
  hasPackages: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  requirePermissionMock.mockResolvedValue(actor);
  listPatientsMock.mockResolvedValue({ rows: [patient], total: 1, page: 1, pageCount: 1 });
});

afterEach(cleanup);

describe("PatientsPage", () => {
  it("AC-18: requires patients:manage before reading patients", async () => {
    await PatientsPage();
    expect(requirePermissionMock).toHaveBeenCalledWith("patients:manage");
    expect(requirePermissionMock.mock.invocationCallOrder[0]).toBeLessThan(listPatientsMock.mock.invocationCallOrder[0]);
  });

  it("renders the first page of the unfiltered list", async () => {
    render(await PatientsPage());
    expect(listPatientsMock).toHaveBeenCalledWith({ q: "", page: 1 });
    expect(screen.getByRole("heading", { level: 1, name: "Pacientes" })).toBeTruthy();
    expect(screen.getByText("Ejemplo, Prueba Dos")).toBeTruthy();
    expect(screen.getByText("3 / 8 usadas")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ver cronograma de Prueba Dos Ejemplo" })).toBeTruthy();
  });

  it.each([
    ["without a session", "/sign-in"],
    ["without patients:manage or active access", "/"],
  ])("AC-18: %s reads and renders nothing and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(PatientsPage()).rejects.toThrow(`REDIRECT ${url}`);
    expect(listPatientsMock).not.toHaveBeenCalled();
  });
});
