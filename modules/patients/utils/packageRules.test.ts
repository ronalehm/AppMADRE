import { describe, expect, it } from "vitest";
import type { PackageBilling, SessionStatus } from "../types/patients.types";
import { countUsedSessions, packageRequiresPayment, packagesInProgress, usageText } from "./packageRules";

const pack = (id: string, ...statuses: SessionStatus[]) => ({
  id,
  imported: true,
  billing: "package" as PackageBilling,
  totalSessions: 8 as number | null,
  sessions: statuses.map((status) => ({ status })),
});
const appPack = (id: string, ...statuses: SessionStatus[]) => ({ ...pack(id, ...statuses), imported: false });
const perSession = (id: string, ...statuses: SessionStatus[]) => ({
  ...appPack(id, ...statuses),
  billing: "per_session" as const,
  totalSessions: null,
});
const times = (count: number, status: SessionStatus) => Array<SessionStatus>(count).fill(status);
const inProgressIds = (...packages: ReturnType<typeof pack>[]) => packagesInProgress(packages).map(({ id }) => id);

describe("countUsedSessions (RN-09, AC-09)", () => {
  it("counts 2 attended, 1 missed and 1 rescheduled as 3", () => {
    expect(countUsedSessions(pack("a", "attended", "attended", "missed", "rescheduled").sessions)).toBe(3);
  });

  it.each<[SessionStatus, number]>([
    ["attended", 1],
    ["missed", 1],
    ["pending", 0],
    ["rescheduled", 0],
    ["made_up", 0],
    ["advanced", 0],
  ])("counts one %s session as %i", (status, used) => {
    expect(countUsedSessions([{ status }])).toBe(used);
  });

  it("is 0 without sessions", () => {
    expect(countUsedSessions([])).toBe(0);
  });
});

describe("packagesInProgress (RN-06, AC-09)", () => {
  it("returns every package with a pending session, in the given order", () => {
    expect(inProgressIds(pack("a", "attended", "pending"), pack("b", "attended"), pack("c", "pending"))).toEqual(["a", "c"]);
  });

  it("leaves out the last package when only an earlier one has a pending session", () => {
    expect(inProgressIds(pack("a", "pending"), pack("b", "attended"))).toEqual(["a"]);
  });

  it("falls back to only the last package when none has a pending session", () => {
    expect(inProgressIds(pack("a", "attended"), pack("b", "missed", "rescheduled"))).toEqual(["b"]);
  });

  it("falls back to a last package without sessions", () => {
    expect(inProgressIds(pack("a", "attended"), pack("b"))).toEqual(["b"]);
  });

  it("is empty without packages", () => {
    expect(inProgressIds()).toEqual([]);
  });
});

describe("packagesInProgress for packages created in the app (RN-37, AC-42)", () => {
  it("keeps a new one of 8 without sessions next to an imported one with pending sessions", () => {
    expect(inProgressIds(pack("a", "pending"), appPack("b"))).toEqual(["a", "b"]);
  });

  it("drops one with 8 sessions not rescheduled and none pending", () => {
    expect(inProgressIds(appPack("a", ...times(7, "attended"), "missed"), appPack("b"))).toEqual(["b"]);
  });

  it("keeps it as the last one when there is no other", () => {
    expect(inProgressIds(appPack("a", ...times(8, "attended")))).toEqual(["a"]);
  });

  it("keeps a full one while a session is pending", () => {
    expect(inProgressIds(appPack("a", ...times(7, "attended"), "pending"), appPack("b"))).toEqual(["a", "b"]);
  });

  it("does not count rescheduled sessions towards the total", () => {
    const rescheduled = appPack("a", ...times(7, "attended"), "rescheduled");
    expect(inProgressIds(rescheduled, appPack("b"))).toEqual(["a", "b"]);
  });

  it("keeps a per session one only without sessions or with a pending one", () => {
    expect(inProgressIds(perSession("a"), perSession("b", "attended"), perSession("c", "pending"))).toEqual(["a", "c"]);
  });

  it("leaves imported packages on RN-06, without looking at their total", () => {
    expect(inProgressIds(pack("a"), pack("b", "attended"), appPack("c"))).toEqual(["c"]);
  });
});

describe("usageText", () => {
  it.each<[number | null, number, string]>([
    [8, 0, "0 / 8 usadas"],
    [8, 1, "1 / 8 usadas"],
    [1, 1, "1 / 1 usadas"],
    [null, 0, "0 usadas"],
    [null, 1, "1 usada"],
    [null, 2, "2 usadas"],
  ])("with a total of %s and %i used reads %j", (totalSessions, used, text) => {
    expect(usageText({ totalSessions, used })).toBe(text);
  });
});

describe("packageRequiresPayment (RN-31, AC-38)", () => {
  const of = (totalSessions: number) => ({ billing: "package" as const, totalSessions });
  const bySession = { billing: "per_session" as const, totalSessions: null };

  it.each([of(8), bySession])("requires it to create %j", (next) => {
    expect(packageRequiresPayment(null, next)).toBe(true);
  });

  it.each([
    ["the total grows", of(8), of(9)],
    ["a package turns per session", of(8), bySession],
    ["per session turns into a package", bySession, of(1)],
  ])("requires it when %s", (_case, previous, next) => {
    expect(packageRequiresPayment(previous, next)).toBe(true);
  });

  it.each([
    ["the total goes down", of(8), of(6)],
    ["the total stays", of(8), of(8)],
    ["a per session package stays", bySession, bySession],
  ])("does not require it when %s", (_case, previous, next) => {
    expect(packageRequiresPayment(previous, next)).toBe(false);
  });
});
