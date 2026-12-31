import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, redirectMock, viewMock, listProfessionalsMock, getProfessionalMock, getScheduleMock } =
  vi.hoisted(() => ({
    requirePermissionMock: vi.fn(),
    redirectMock: vi.fn(),
    viewMock: vi.fn(),
    listProfessionalsMock: vi.fn(),
    getProfessionalMock: vi.fn(),
    getScheduleMock: vi.fn(),
  }));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("@/lib/auth", () => ({ requirePermission: requirePermissionMock }));
// The view has its own tests; here only what the page hands to it matters.
vi.mock("@/modules/availability", () => ({
  AvailabilityView: (props: object) => {
    viewMock(props);
    return null;
  },
}));
vi.mock("@/modules/availability/server", () => ({
  listProfessionals: listProfessionalsMock,
  getProfessional: getProfessionalMock,
  getSchedule: getScheduleMock,
}));

import { can, type Permission, type Role } from "@/lib/roles";

import AvailabilityPage from "./page";

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const own = { id: ACTOR_ID, name: "Ana Propia" };
const other = { id: OTHER_ID, name: "Beto Ajeno" };
const schedule = [{ weekday: 1, start: "09:00", end: "10:00" }];

// Applies the real permission matrix, redirecting like requirePermission does.
function signedInAs(role: Role, isPsychologist = false) {
  requirePermissionMock.mockImplementation(async (permission: Permission) => {
    if (!can(role, permission, isPsychologist)) throw new Error("REDIRECT /");
    return { id: ACTOR_ID, role, isPsychologist };
  });
}

async function open(query: Record<string, string | string[]> = {}) {
  render(await AvailabilityPage({ searchParams: Promise.resolve(query) }));
  return viewMock.mock.lastCall?.[0];
}

function expectNothingRead() {
  expect(listProfessionalsMock).not.toHaveBeenCalled();
  expect(getProfessionalMock).not.toHaveBeenCalled();
  expect(getScheduleMock).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
  redirectMock.mockImplementation((url: string) => {
    throw new Error(`REDIRECT ${url}`);
  });
  listProfessionalsMock.mockResolvedValue([own, other]);
  getProfessionalMock.mockImplementation(async (id: string) => [own, other].find((item) => item.id === id) ?? null);
  getScheduleMock.mockResolvedValue(schedule);
});

afterEach(cleanup);

describe("AvailabilityPage", () => {
  it("requires dashboard:view", async () => {
    signedInAs("psychologist");

    await open();

    expect(requirePermissionMock).toHaveBeenCalledWith("dashboard:view");
  });

  it("AC-01: shows a psychologist their own week, without the selector", async () => {
    signedInAs("psychologist");

    const props = await open();

    expect(props).toStrictEqual({ professional: own, schedule });
    expect(getScheduleMock).toHaveBeenCalledWith(ACTOR_ID);
    expect(listProfessionalsMock).not.toHaveBeenCalled();
  });

  it("AC-03: ignores ?professional for a psychologist", async () => {
    signedInAs("psychologist");

    const props = await open({ professional: OTHER_ID });

    expect(props).toStrictEqual({ professional: own, schedule });
    expect(getProfessionalMock).not.toHaveBeenCalledWith(OTHER_ID);
    expect(getScheduleMock).not.toHaveBeenCalledWith(OTHER_ID);
  });

  it.each([
    ["reception", false],
    ["admin", false],
    ["superadmin", false],
    ["reception", true],
    ["admin", true],
    ["superadmin", true],
  ] as const)("AC-02: lets %s (marked: %s) pick a professional", async (role, marked) => {
    signedInAs(role, marked);

    const props = await open({ professional: OTHER_ID });

    expect(props).toStrictEqual({ professionals: [own, other], professional: other, schedule });
    expect(getScheduleMock).toHaveBeenCalledWith(OTHER_ID);
  });

  it.each([
    ["no parameter", {}],
    ["a repeated parameter", { professional: [OTHER_ID, ACTOR_ID] }],
    ["an id that is not a professional", { professional: "nope" }],
  ])("AC-02: chooses no one with %s and reads no week", async (_case, query) => {
    signedInAs("reception");

    const props = await open(query);

    expect(props).toStrictEqual({ professionals: [own, other], professional: null, schedule: [] });
    expect(getScheduleMock).not.toHaveBeenCalled();
  });

  it("AC-04: redirects a user and reads nothing", async () => {
    signedInAs("user");

    await expect(open({ professional: OTHER_ID })).rejects.toThrow("REDIRECT /");
    expect(redirectMock).toHaveBeenCalledWith("/");
    expectNothingRead();
  });

  it("AC-04: redirects without a session and reads nothing", async () => {
    requirePermissionMock.mockRejectedValue(new Error("REDIRECT /sign-in"));

    await expect(open()).rejects.toThrow("REDIRECT /sign-in");
    expectNothingRead();
  });
});
