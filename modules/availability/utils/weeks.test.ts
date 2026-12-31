import { describe, expect, it } from "vitest";
import type { Schedule, StoredWeek } from "../types/availability.types";
import {
  addDays,
  getPastWeeks,
  getPreviousWeek,
  getShownWeeks,
  getUsualSchedule,
  getWeekDeadline,
  getWritableWeeks,
  isMonday,
  isWeekOpen,
  weekRange,
  workdays,
} from "./weeks";

describe("weekRange", () => {
  it.each([
    ["2027-01-04", "4 al 9 ene"], // AC-37: Monday to Saturday
    ["2026-12-28", "28 dic al 2 ene"], // across months and years
    ["2027-03-29", "29 mar al 3 abr"], // across months
  ])("names the week of %s", (weekStart, range) => {
    expect(weekRange(weekStart)).toBe(range);
  });
});

describe("workdays", () => {
  it("AC-12: keeps Monday to Saturday and drops Sunday", () => {
    const block = (weekday: number) => ({ weekday, start: "09:00", end: "10:00" });
    expect(workdays([block(1), block(6), block(7)])).toEqual([block(1), block(6)]);
  });
});

describe("addDays and isMonday", () => {
  it("crosses months, years and leap days", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("recognizes Mondays only", () => {
    expect(isMonday("2027-01-04")).toBe(true);
    expect(isMonday("2027-01-03")).toBe(false);
    expect(isMonday("2027-01-05")).toBe(false);
  });
});

describe("getWeekDeadline", () => {
  it.each([
    ["2027-01-11", "2027-01-08T23:00:00.000Z"],
    ["2027-01-04", "2027-01-01T23:00:00.000Z"], // previous year
    ["2026-03-02", "2026-02-27T23:00:00.000Z"], // previous month
  ])("is the previous Friday at 18:00 in Lima (%s)", (weekStart, deadline) => {
    expect(getWeekDeadline(weekStart).toISOString()).toBe(deadline);
  });

  it("AC-07: is open at 17:59:59 and closed at 18:00:00", () => {
    expect(isWeekOpen("2027-01-04", new Date("2027-01-01T17:59:59-05:00"))).toBe(true);
    expect(isWeekOpen("2027-01-04", new Date("2027-01-01T22:59:59.999Z"))).toBe(true);
    expect(isWeekOpen("2027-01-04", new Date("2027-01-01T23:00:00Z"))).toBe(false);
  });
});

describe("getShownWeeks and getWritableWeeks", () => {
  const before = new Date("2027-01-01T17:59:59-05:00");
  const after = new Date("2027-01-01T18:00:00-05:00");

  it("shows the current week and the 4 open ones before the deadline", () => {
    const shown = ["2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25"];
    expect(getShownWeeks(before)).toEqual(shown);
    expect(getWritableWeeks(before, false)).toEqual(shown.slice(1));
    expect(getWritableWeeks(before, true)).toEqual(shown);
  });

  it("adds the expired next week and moves the window after the deadline", () => {
    const shown = ["2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01"];
    expect(getShownWeeks(after)).toEqual(shown);
    expect(getWritableWeeks(after, false)).toEqual(shown.slice(2));
    expect(getWritableWeeks(after, true)).toEqual(shown);
  });

  it.each([
    ["Sunday night in Lima, already Monday in UTC", "2027-01-04T02:00:00Z", "2026-12-28", "2027-01-11"],
    ["Monday 00:00 in Lima", "2027-01-04T05:00:00Z", "2027-01-04", "2027-01-11"],
    ["Saturday", "2027-01-02T12:00:00-05:00", "2026-12-28", "2027-01-11"],
  ])("takes the current week from the date in Lima: %s", (_, now, current, firstOpen) => {
    expect(getShownWeeks(new Date(now))[0]).toBe(current);
    expect(getWritableWeeks(new Date(now), false)[0]).toBe(firstOpen);
    expect(getWritableWeeks(new Date(now), false)).toHaveLength(4);
  });
});

describe("getPastWeeks", () => {
  it("AC-112: gives the 8 Mondays before the current week, oldest first, across years", () => {
    expect(getPastWeeks(new Date("2027-01-13T12:00:00-05:00"))).toEqual([
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
      "2026-12-07",
      "2026-12-14",
      "2026-12-21",
      "2026-12-28",
      "2027-01-04",
    ]);
  });

  it.each([
    ["Sunday night in Lima, already Monday in UTC", "2027-01-04T02:00:00Z", "2026-12-21"],
    ["Monday 00:00 in Lima", "2027-01-04T05:00:00Z", "2026-12-28"],
  ])("AC-112: ends right before the current week in Lima: %s", (_, now, last) => {
    const past = getPastWeeks(new Date(now));
    expect(past).toHaveLength(8);
    expect(past.at(-1)).toBe(last);
    expect(addDays(last, 7)).toBe(getShownWeeks(new Date(now))[0]);
  });

  it("AC-114: none of them is shown as current or writable, not even for a late load", () => {
    const now = new Date("2027-01-01T18:00:00-05:00");
    const others = [...getShownWeeks(now), ...getWritableWeeks(now, true)];
    expect(getPastWeeks(now).filter((week) => others.includes(week))).toEqual([]);
  });
});

const at = (weekday: number, start = "09:00", end = "10:00") => ({ weekday, start, end });

const A = [at(1), at(2)];
const B = [at(3)];
const C = [at(4)];
const RECURRING = [at(5)];
const TARGET = "2027-02-01";

// Submitted weeks before TARGET, from the most recent to the oldest.
const history = (...schedules: Schedule[]): StoredWeek[] =>
  schedules.map((intervals, index) => ({
    weekStart: addDays(TARGET, -7 * (index + 1)),
    status: "submitted",
    intervals,
  }));

// Not submitted, the week itself and a later one: none of them counts.
const ignored: StoredWeek[] = [
  { weekStart: addDays(TARGET, -7), status: "draft", intervals: C },
  { weekStart: TARGET, status: "submitted", intervals: C },
  { weekStart: addDays(TARGET, 7), status: "submitted", intervals: C },
];

describe("getUsualSchedule", () => {
  const from = (weeks: number) => addDays(TARGET, -7 * weeks);

  it("AC-04: takes the most repeated of the last 4 submitted, whatever the order given", () => {
    expect(getUsualSchedule(TARGET, history(B, A, C, A).toReversed(), RECURRING)).toEqual({
      intervals: A,
      from: from(2),
    });
  });

  it("AC-04: breaks a tie with the most recent one", () => {
    expect(getUsualSchedule(TARGET, history(A, B, B, A), RECURRING)).toEqual({ intervals: A, from: from(1) });
  });

  it("AC-04: ignores a fifth older week", () => {
    expect(getUsualSchedule(TARGET, history(A, A, B, B, B), RECURRING)).toEqual({ intervals: A, from: from(1) });
  });

  it("works with fewer than 4", () => {
    expect(getUsualSchedule(TARGET, history(B), RECURRING)).toEqual({ intervals: B, from: from(1) });
  });

  it("does not depend on the order of the intervals", () => {
    expect(getUsualSchedule(TARGET, history(B, A, A.toReversed()), RECURRING)?.from).toBe(from(2));
  });

  it("counts an empty submitted week like any other", () => {
    expect(getUsualSchedule(TARGET, history([], A, []), RECURRING)).toEqual({ intervals: [], from: from(1) });
  });

  it("does not count drafts, the week itself or later ones", () => {
    const stored = [...ignored, { weekStart: from(2), status: "submitted" as const, intervals: A }];
    expect(getUsualSchedule(TARGET, stored, RECURRING)).toEqual({ intervals: A, from: from(2) });
  });

  it("falls back to the recurring schedule, and to nothing without it", () => {
    expect(getUsualSchedule(TARGET, ignored, RECURRING)).toEqual({ intervals: RECURRING, from: "recurring" });
    expect(getUsualSchedule(TARGET, [], [])).toBeNull();
  });
});

describe("getPreviousWeek", () => {
  it("is the latest submitted week before the given one", () => {
    const stored = [...ignored, ...history(A, B).toReversed()];
    expect(getPreviousWeek(TARGET, stored)).toEqual({ intervals: A, from: addDays(TARGET, -7) });
  });

  it("is null without an earlier submitted week", () => {
    expect(getPreviousWeek(TARGET, ignored)).toBeNull();
  });
});
