import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requirePermissionMock, redirectMock, viewMock, listProfessionalsMock, getProfessionalMock, getPlanningWeeksMock } =
  vi.hoisted(() => ({
    requirePermissionMock: vi.fn(),
    redirectMock: vi.fn(),
    viewMock: vi.fn(),
    listProfessionalsMock: vi.fn(),
    getProfessionalMock: vi.fn(),
    getPlanningWeeksMock: vi.fn(),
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
  getPlanningWeeks: getPlanningWeeksMock,
}));

import { can, type Permission, type Role } from "@/lib/roles";

import AvailabilityPage from "./page";

const ACTOR_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const own = { id: ACTOR_ID, name: "Ana Propia" };
const other = { id: OTHER_ID, name: "Beto Ajeno" };
// The page only hands the weeks to the view, so their shape does not matter here.
const weeks = [{ weekStart: "2027-01-04" }];
const NOW = new Date("2027-01-01T17:59:59-05:00");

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
  expect(getPlanningWeeksMock).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  redirectMock.mockImplementation((url: string) => {
    throw new Error(`REDIRECT ${url}`);
  });
  listProfessionalsMock.mockResolvedValue([own, other]);
  getProfessionalMock.mockImplementation(async (id: string) => [own, other].find((item) => item.id === id) ?? null);
  getPlanningWeeksMock.mockResolvedValue(weeks);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("AvailabilityPage", () => {
  it("requires dashboard:view", async () => {
    signedInAs("psychologist");

    await open();

    expect(requirePermissionMock).toHaveBeenCalledWith("dashboard:view");
  });

  it("AC-01: shows a psychologist their own weeks, without the selector", async () => {
    signedInAs("psychologist");

    const props = await open();

    expect(props).toStrictEqual({ professional: own, weeks, initialWeek: undefined, isOwn: true });
    expect(getPlanningWeeksMock).toHaveBeenCalledWith(ACTOR_ID, NOW, false);
    expect(listProfessionalsMock).not.toHaveBeenCalled();
  });

  it("AC-10: ignores ?professional for a psychologist", async () => {
    signedInAs("psychologist");

    const props = await open({ professional: OTHER_ID });

    expect(props).toStrictEqual({ professional: own, weeks, initialWeek: undefined, isOwn: true });
    expect(getProfessionalMock).not.toHaveBeenCalledWith(OTHER_ID);
    expect(getPlanningWeeksMock).not.toHaveBeenCalledWith(OTHER_ID, NOW, false);
  });

  it("AC-10: reads no week when the own record is not a professional", async () => {
    signedInAs("psychologist");
    getProfessionalMock.mockResolvedValue(null);

    const props = await open({ professional: OTHER_ID });

    expect(props).toStrictEqual({ professional: null, weeks: [], initialWeek: undefined, isOwn: false });
    expect(getPlanningWeeksMock).not.toHaveBeenCalled();
  });

  it.each([
    ["reception", false],
    ["admin", false],
    ["superadmin", false],
    ["reception", true],
    ["admin", true],
    ["superadmin", true],
  ] as const)("AC-08: lets %s (marked: %s) pick a professional and load late", async (role, marked) => {
    signedInAs(role, marked);

    const props = await open({ professional: OTHER_ID });

    expect(props).toStrictEqual({
      professionals: [own, other],
      professional: other,
      weeks,
      initialWeek: undefined,
      isOwn: false,
    });
    expect(getPlanningWeeksMock).toHaveBeenCalledWith(OTHER_ID, NOW, true);
  });

  it("addresses marked staff as the owner of their own weeks", async () => {
    signedInAs("reception", true);

    const props = await open({ professional: ACTOR_ID });

    expect(props).toMatchObject({ professional: own, isOwn: true });
    expect(getPlanningWeeksMock).toHaveBeenCalledWith(ACTOR_ID, NOW, true);
  });

  it.each([
    ["no parameter", {}],
    ["a repeated parameter", { professional: [OTHER_ID, ACTOR_ID] }],
    ["an id that is not a professional", { professional: "nope" }],
  ])("AC-10: chooses no one with %s and reads no week", async (_case, query) => {
    signedInAs("reception");

    const props = await open(query);

    expect(props).toStrictEqual({
      professionals: [own, other],
      professional: null,
      weeks: [],
      initialWeek: undefined,
      isOwn: false,
    });
    expect(getPlanningWeeksMock).not.toHaveBeenCalled();
  });

  it.each(["psychologist", "reception"] as const)("opens on the week in ?week for %s", async (role) => {
    signedInAs(role);

    const props = await open({ professional: ACTOR_ID, week: "2027-01-11" });

    expect(props).toMatchObject({ initialWeek: "2027-01-11" });
  });

  it("ignores a repeated ?week", async () => {
    signedInAs("psychologist");

    const props = await open({ week: ["2027-01-11", "2027-01-18"] });

    expect(props).toMatchObject({ initialWeek: undefined });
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
