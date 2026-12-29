import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock } = vi.hoisted(() => ({ requirePermissionMock: vi.fn() }));

vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));

import AgendaPage from "./page";

const actor = { id: "row-1", clerkUserId: "user_123", email: "ana@example.com", role: "user" };

beforeEach(() => {
  vi.clearAllMocks();
  requirePermissionMock.mockResolvedValue(actor);
});

afterEach(cleanup);

describe("AgendaPage", () => {
  it("requires dashboard:view", async () => {
    await AgendaPage();
    expect(requirePermissionMock).toHaveBeenCalledWith("dashboard:view");
  });

  it("AC-01: shows the title, the sample data notice, the day, the filter and the appointments, in that order", async () => {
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
  });

  it.each([
    ["AC-10: without a session", "/sign-in"],
    ["AC-11: without permission", "/"],
  ])("%s does not render the Agenda and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(AgendaPage()).rejects.toThrow(`REDIRECT ${url}`);
  });
});
