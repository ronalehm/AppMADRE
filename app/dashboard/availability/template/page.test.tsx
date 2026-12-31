import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, redirectMock, editorMock, getProfessionalMock, getTemplateSetMock, getSuggestionMock } =
  vi.hoisted(() => ({
    requirePermissionMock: vi.fn(),
    redirectMock: vi.fn(),
    editorMock: vi.fn(),
    getProfessionalMock: vi.fn(),
    getTemplateSetMock: vi.fn(),
    getSuggestionMock: vi.fn(),
  }));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
// The editor has its own tests; here only what the page hands to it matters.
vi.mock("@/modules/availability", () => ({
  TemplateEditor: (props: object) => {
    editorMock(props);
    return null;
  },
}));
vi.mock("@/modules/availability/server", () => ({
  getProfessional: getProfessionalMock,
  getTemplateSet: getTemplateSetMock,
  getTemplateSuggestion: getSuggestionMock,
}));

import { can, type Permission, type Role } from "@/lib/roles";

import TemplatePage from "./page";

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const own = { id: ACTOR_ID, name: "Ana Propia" };
const other = { id: OTHER_ID, name: "Beto Ajeno" };
// The page only hands these to the editor, so their content does not matter here.
const templateSet = { revision: 2, templates: [], principalId: "t" };
const suggestion = [{ weekday: 1, start: "09:00", end: "13:00" }];

// Applies the real permission matrix, redirecting like requirePermission does.
function signedInAs(role: Role, isPsychologist = false) {
  requirePermissionMock.mockImplementation(async (permission: Permission) => {
    if (!can(role, permission, isPsychologist)) throw new Error("REDIRECT /");
    return { id: ACTOR_ID, role, isPsychologist };
  });
}

async function open(query: Record<string, string | string[]> = {}) {
  render(await TemplatePage({ searchParams: Promise.resolve(query) }));
  return editorMock.mock.lastCall?.[0];
}

function expectNothingRead() {
  expect(getProfessionalMock).not.toHaveBeenCalled();
  expect(getTemplateSetMock).not.toHaveBeenCalled();
  expect(getSuggestionMock).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
  redirectMock.mockImplementation((url: string) => {
    throw new Error(`REDIRECT ${url}`);
  });
  getProfessionalMock.mockImplementation(async (id: string) => [own, other].find((item) => item.id === id) ?? null);
  getTemplateSetMock.mockResolvedValue(templateSet);
  getSuggestionMock.mockResolvedValue(suggestion);
});

afterEach(cleanup);

describe("TemplatePage", () => {
  it("requires dashboard:view", async () => {
    signedInAs("psychologist");

    await open();

    expect(requirePermissionMock).toHaveBeenCalledWith("dashboard:view");
  });

  it("AC-01: shows a psychologist their stored templates, with no suggestion", async () => {
    signedInAs("psychologist");

    const props = await open();

    expect(props).toStrictEqual({ professionalId: ACTOR_ID, templateSet, suggestion: null });
    expect(getTemplateSetMock).toHaveBeenCalledWith(ACTOR_ID);
    expect(getSuggestionMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/Ana Propia/)).toBeNull();
  });

  it("AC-04: reads the suggestion only when there are no templates", async () => {
    signedInAs("psychologist");
    getTemplateSetMock.mockResolvedValue(null);

    const props = await open();

    expect(props).toStrictEqual({ professionalId: ACTOR_ID, templateSet: null, suggestion });
    expect(getSuggestionMock).toHaveBeenCalledWith(ACTOR_ID);
  });

  it("AC-06: never reads the templates of another for a psychologist", async () => {
    signedInAs("psychologist");
    getTemplateSetMock.mockResolvedValue(null);

    const props = await open({ professional: OTHER_ID });

    expect(props).toMatchObject({ professionalId: ACTOR_ID });
    expect(getProfessionalMock).not.toHaveBeenCalledWith(OTHER_ID);
    expect(getTemplateSetMock).not.toHaveBeenCalledWith(OTHER_ID);
    expect(getSuggestionMock).not.toHaveBeenCalledWith(OTHER_ID);
  });

  it.each([
    ["reception", false],
    ["admin", false],
    ["superadmin", false],
    ["reception", true],
  ] as const)("lets %s (marked: %s) open the templates of a professional, named", async (role, marked) => {
    signedInAs(role, marked);

    const props = await open({ professional: OTHER_ID });

    expect(props).toStrictEqual({ professionalId: OTHER_ID, templateSet, suggestion: null });
    expect(screen.getByText(/Beto Ajeno/)).toBeTruthy();
  });

  it.each([
    ["no parameter", {}],
    ["a repeated parameter", { professional: [OTHER_ID, ACTOR_ID] }],
    ["an id that is not a professional", { professional: "nope" }],
  ])("sends staff with %s to choose one, reading no template", async (_case, query) => {
    signedInAs("reception");

    await expect(open(query)).rejects.toThrow("REDIRECT /dashboard/availability");
    expect(getTemplateSetMock).not.toHaveBeenCalled();
    expect(getSuggestionMock).not.toHaveBeenCalled();
  });

  it("reads no template when the own record is not a professional", async () => {
    signedInAs("psychologist");
    getProfessionalMock.mockResolvedValue(null);

    await expect(open()).rejects.toThrow("REDIRECT /dashboard/availability");
    expect(getTemplateSetMock).not.toHaveBeenCalled();
    expect(getSuggestionMock).not.toHaveBeenCalled();
  });

  it("AC-06: redirects a user and reads nothing", async () => {
    signedInAs("user");

    await expect(open({ professional: OTHER_ID })).rejects.toThrow("REDIRECT /");
    expect(redirectMock).toHaveBeenCalledWith("/");
    expectNothingRead();
  });

  it("AC-06: redirects without a session and reads nothing", async () => {
    requirePermissionMock.mockRejectedValue(new Error("REDIRECT /sign-in"));

    await expect(open()).rejects.toThrow("REDIRECT /sign-in");
    expectNothingRead();
  });
});
