import { describe, expect, it } from "vitest";
import type { SessionStatus } from "../types/patients.types";
import { countUsedSessions, packagesInProgress } from "./packageRules";

const pack = (id: string, ...statuses: SessionStatus[]) => ({ id, sessions: statuses.map((status) => ({ status })) });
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
