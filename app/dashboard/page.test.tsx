import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock } = vi.hoisted(() => ({ requirePermissionMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
// Stand-in for the replaced account summary: it must not appear on Inicio.
vi.mock("@/modules/account", () => ({ AccountSummary: () => <p>Hola, Ana</p> }));

import {
  SAMPLE_BALANCES,
  SAMPLE_CLIENTS,
  SAMPLE_PATIENTS,
} from "@/modules/reception/data/sample";

import DashboardPage from "./page";

const NO_ACCESS =
  "Todavía no hay información para mostrar con tu usuario. No es un error. Si necesitas ver pacientes o la agenda, pídeselo a un administrador.";

const SAMPLE_VALUES = [
  ...SAMPLE_CLIENTS.flatMap(({ fullName, phone }) => [fullName, phone]),
  ...SAMPLE_PATIENTS.flatMap(({ fullName, docNumber }) => [fullName, docNumber]),
  ...SAMPLE_BALANCES.map(({ amount }) => amount.toFixed(2)),
];

const actor = {
  id: "row-1",
  clerkUserId: "user_123",
  email: "ana@example.com",
  role: "reception",
  isPsychologist: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  requirePermissionMock.mockResolvedValue(actor);
});

afterEach(cleanup);

describe("DashboardPage", () => {
  it("AC-13: requires dashboard:view", async () => {
    await DashboardPage();
    expect(requirePermissionMock).toHaveBeenCalledWith("dashboard:view");
  });

  it.each(["reception", "admin", "superadmin"])(
    "AC-21: shows %s Inicio, the patient links, the sample data notice and Por hacer, in that order",
    async (role) => {
      requirePermissionMock.mockResolvedValue({ ...actor, role });
      render(await DashboardPage());
      const newAttention = screen.getByRole("link", { name: "Nueva atención" });
      const patients = screen.getByRole("link", { name: "Pacientes" });
      const blocks = [
        screen.getByRole("heading", { level: 1, name: "Inicio" }),
        newAttention,
        patients,
        screen.getByText("Datos de prueba"),
        screen.getByRole("heading", { level: 2, name: "Por hacer" }),
      ];

      blocks.slice(1).forEach((block, index) => {
        expect(blocks[index].compareDocumentPosition(block)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(newAttention.getAttribute("href")).toBe("/dashboard/attention/new");
      expect(patients.getAttribute("href")).toBe("/dashboard/patients");
      expect(screen.queryByRole("searchbox")).toBeNull();
      expect(screen.getByRole("region", { name: "Por llamar" })).toBeTruthy();
      expect(screen.getByRole("region", { name: "Por cobrar" })).toBeTruthy();
      expect(screen.queryByText(NO_ACCESS)).toBeNull();
    },
  );

  it.each(["user", "psychologist"])(
    "AC-22: shows %s only Inicio and the no-access message, without links",
    async (role) => {
      requirePermissionMock.mockResolvedValue({ ...actor, role });
      const { container } = render(await DashboardPage());

      expect(screen.getByRole("heading", { level: 1, name: "Inicio" })).toBeTruthy();
      expect(screen.getByText(NO_ACCESS)).toBeTruthy();
      expect(container.textContent).toBe(`Inicio${NO_ACCESS}`);
      expect(screen.queryByRole("searchbox")).toBeNull();
      expect(screen.queryByRole("link")).toBeNull();
      for (const value of SAMPLE_VALUES) expect(container.innerHTML).not.toContain(value);
    },
  );

  it("AC-01: does not show the account summary", async () => {
    render(await DashboardPage());
    expect(screen.queryByText(/^Hola,/)).toBeNull();
  });

  it.each([
    ["AC-06: without a session", "/sign-in"],
    ["AC-06: without active access", "/"],
  ])("%s does not render Inicio and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(DashboardPage()).rejects.toThrow(`REDIRECT ${url}`);
  });
});
