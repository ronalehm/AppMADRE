import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, listAdmissionCatalogMock } = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  listAdmissionCatalogMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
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
// Stand-in for the replaced account summary: it must not appear on Inicio.
vi.mock("@/modules/account", () => ({ AccountSummary: () => <p>Hola, Ana</p> }));

import { SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "@/modules/reception/data/sample";

import DashboardPage from "./page";

const NO_ACCESS =
  "Todavía no hay información para mostrar con tu usuario. No es un error. Si necesitas ver pacientes o la agenda, pídeselo a un administrador.";

const SAMPLE_VALUES = [
  ...SAMPLE_CLIENTS.flatMap(({ fullName, phone }) => [fullName, phone]),
  ...SAMPLE_PATIENTS.flatMap(({ fullName, docNumber }) => [fullName, docNumber]),
];

const REMOVED_TEXTS = ["Por hacer", "Por llamar", "Por cobrar", "Datos de prueba"];

const actor = {
  id: "row-1",
  clerkUserId: "user_123",
  email: "ana@example.com",
  role: "reception",
  isPsychologist: false,
};

const expectNoSampleContent = (container: HTMLElement) => {
  for (const value of [...REMOVED_TEXTS, ...SAMPLE_VALUES]) expect(container.innerHTML).not.toContain(value);
};

beforeEach(() => {
  vi.clearAllMocks();
  requirePermissionMock.mockResolvedValue(actor);
  listAdmissionCatalogMock.mockResolvedValue([]);
});

afterEach(cleanup);

describe("DashboardPage", () => {
  it("requires dashboard:view", async () => {
    await DashboardPage();
    expect(requirePermissionMock).toHaveBeenCalledWith("dashboard:view");
  });

  it.each([
    ["reception", false],
    ["admin", false],
    ["superadmin", false],
    ["reception", true],
  ])("AC-01: shows %s (psychologist: %s) Inicio with the document search first", async (role, isPsychologist) => {
    requirePermissionMock.mockResolvedValue({ ...actor, role, isPsychologist });
    const { container } = render(await DashboardPage());

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const title = screen.getByRole("heading", { level: 1, name: "Inicio" });
    const section = screen.getByRole("heading", { level: 2, name: "Nueva atención" });
    expect(title.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(document.activeElement).toBe(screen.getByLabelText("Número de documento"));
    // Filled is the default button variant.
    const filled = screen.getAllByRole("button").filter((button) => button.classList.contains("bg-primary"));
    expect(filled).toEqual([screen.getByRole("button", { name: "Buscar" })]);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText(NO_ACCESS)).toBeNull();
    expectNoSampleContent(container);
  });

  it("AC-01: reads the catalog and passes it with the session email to the admission", async () => {
    const services = [{ id: 1 }];
    listAdmissionCatalogMock.mockResolvedValue(services);

    const element = await DashboardPage();
    const admission = element.props.children.at(-1);

    expect(listAdmissionCatalogMock).toHaveBeenCalledTimes(1);
    expect(admission.props).toEqual({ services, actorEmail: actor.email });
  });

  it.each(["user", "psychologist"])(
    "AC-03, AC-07: shows %s only Inicio and the no-access message, reading nothing",
    async (role) => {
      requirePermissionMock.mockResolvedValue({ ...actor, role });
      const { container } = render(await DashboardPage());

      expect(screen.getByRole("heading", { level: 1, name: "Inicio" })).toBeTruthy();
      expect(container.textContent).toBe(`Inicio${NO_ACCESS}`);
      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();
      expect(container.querySelector("input")).toBeNull();
      expect(listAdmissionCatalogMock).not.toHaveBeenCalled();
      expectNoSampleContent(container);
    },
  );

  it("does not show the account summary", async () => {
    render(await DashboardPage());
    expect(screen.queryByText(/^Hola,/)).toBeNull();
  });

  it.each([
    ["without a session", "/sign-in"],
    ["without active access", "/"],
  ])("AC-04: %s reads nothing and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(DashboardPage()).rejects.toThrow(`REDIRECT ${url}`);
    expect(listAdmissionCatalogMock).not.toHaveBeenCalled();
  });
});
