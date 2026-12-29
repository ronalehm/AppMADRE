import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock } = vi.hoisted(() => ({ requirePermissionMock: vi.fn() }));

vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
vi.mock("@/modules/patients/actions/patients.actions", () => ({
  findPatientAction: vi.fn(),
  registerPatientAction: vi.fn(),
}));

import NewAttentionPage from "./page";

const actor = { id: "row-1", clerkUserId: "user_123", email: "ana@example.com", role: "reception" };

beforeEach(() => {
  vi.clearAllMocks();
  requirePermissionMock.mockResolvedValue(actor);
});

afterEach(cleanup);

describe("NewAttentionPage", () => {
  it("AC-12: requires patients:manage", async () => {
    await NewAttentionPage();
    expect(requirePermissionMock).toHaveBeenCalledWith("patients:manage");
  });

  it("renders the patient identification with a single title", async () => {
    render(await NewAttentionPage());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Nueva atención: paciente" })).toBeTruthy();
  });

  it.each([
    ["without a session", "/sign-in"],
    ["without patients:manage or active access", "/"],
  ])("AC-12: %s renders nothing and redirects to %s", async (_case, url) => {
    requirePermissionMock.mockRejectedValue(new Error(`REDIRECT ${url}`));
    await expect(NewAttentionPage()).rejects.toThrow(`REDIRECT ${url}`);
  });
});
