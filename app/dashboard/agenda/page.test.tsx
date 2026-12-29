import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock } = vi.hoisted(() => ({ requirePermissionMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));

import { can, type Permission, type Role } from "@/lib/roles";

import AgendaPage from "./page";

// Applies the real permission matrix, redirecting like requirePermission does.
function signedInAs(role: Role) {
  requirePermissionMock.mockImplementation(async (permission: Permission) => {
    if (!can(role, permission)) throw new Error("REDIRECT /");
    return { role, isPsychologist: false };
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  signedInAs("reception");
});

afterEach(cleanup);

describe("AgendaPage", () => {
  it("requires agenda:read-all", async () => {
    await AgendaPage();
    expect(requirePermissionMock).toHaveBeenCalledWith("agenda:read-all");
  });

  it.each(["reception", "admin", "superadmin"] as const)(
    "AC-05: shows %s the title, the sample data notice, the day, the filter and the appointments, in that order",
    async (role) => {
      signedInAs(role);
      render(await AgendaPage());
      const blocks = [
        screen.getByRole("heading", { level: 1, name: "Agenda" }),
        screen.getByText("Datos de prueba"),
        screen.getByRole("group", { name: "Día" }),
        screen.getByRole("combobox", { name: "Psicólogo" }),
        screen.getByRole("list"),
      ];

      blocks.slice(1).forEach((block, index) => {
        expect(blocks[index].compareDocumentPosition(block)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      });
    },
  );

  it.each(["user", "psychologist"] as const)(
    "AC-03: does not render the Agenda for %s",
    async (role) => {
      signedInAs(role);
      await expect(AgendaPage()).rejects.toThrow("REDIRECT /");
    },
  );

  it.each([
    ["AC-06: without a session", "/sign-in"],
    ["AC-06: without active access", "/"],
  ])("%s does not render the Agenda and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(AgendaPage()).rejects.toThrow(`REDIRECT ${url}`);
  });
});
