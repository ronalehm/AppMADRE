import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock } = vi.hoisted(() => ({ requirePermissionMock: vi.fn() }));

vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
// Stand-in for the replaced account summary: it must not appear on Inicio.
vi.mock("@/modules/account", () => ({ AccountSummary: () => <p>Hola, Ana</p> }));

import DashboardPage from "./page";

const actor = { id: "row-1", clerkUserId: "user_123", email: "ana@example.com", role: "user" };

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

  it("AC-01: shows Inicio, the sample data notice, the search and Por hacer, in that order", async () => {
    render(await DashboardPage());
    const blocks = [
      screen.getByRole("heading", { level: 1, name: "Inicio" }),
      screen.getByText("Datos de prueba"),
      screen.getByRole("searchbox"),
      screen.getByRole("heading", { level: 2, name: "Por hacer" }),
    ];

    blocks.slice(1).forEach((block, index) => {
      expect(blocks[index].compareDocumentPosition(block)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  it("AC-01: does not show the account summary", async () => {
    render(await DashboardPage());
    expect(screen.queryByText(/^Hola,/)).toBeNull();
  });

  it.each([
    ["AC-12: without a session", "/sign-in"],
    ["AC-13: without permission", "/"],
  ])("%s does not render Inicio and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(DashboardPage()).rejects.toThrow(`REDIRECT ${url}`);
  });
});
