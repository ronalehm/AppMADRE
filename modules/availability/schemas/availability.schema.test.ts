import { describe, expect, it } from "vitest";
import {
  intervalSchema,
  saveWeeksSchema,
  scheduleSchema,
  weekStartSchema,
} from "./availability.schema";

const at = (weekday: number, start: string, end: string) => ({ weekday, start, end });

const messages = (intervals: unknown) => scheduleSchema.safeParse(intervals).error?.issues.map((issue) => issue.message);

describe("intervalSchema", () => {
  it("accepts the limits of the week and of the day", () => {
    expect(intervalSchema.safeParse(at(1, "00:00", "23:59")).success).toBe(true);
    expect(intervalSchema.safeParse(at(7, "09:00", "09:01")).success).toBe(true);
  });

  it.each([
    { start: "9:00" },
    { start: "09:60" },
    { end: "24:00" },
    { end: "12:00:00" },
    { end: "" },
    { weekday: 0 },
    { weekday: 8 },
    { weekday: 1.5 },
    { weekday: "1" },
    { mode: "blocks" },
  ])("AC-06: rejects %j", (invalid) => {
    expect(intervalSchema.safeParse({ ...at(1, "09:00", "12:00"), ...invalid }).success).toBe(false);
  });

  it.each(["09:00", "08:59"])("AC-06: rejects an end at %s with its message", (end) => {
    expect(messages([at(1, "09:00", end)])).toContain("La hora de fin debe ser posterior a la de inicio.");
  });
});

describe("scheduleSchema", () => {
  it.each([
    ["partially", [at(1, "09:00", "10:00"), at(1, "09:59", "11:00")]],
    ["contained", [at(1, "09:00", "12:00"), at(1, "10:00", "11:00")]],
    ["identical", [at(1, "09:00", "10:00"), at(1, "09:00", "10:00")]],
    ["unsorted", [at(1, "14:00", "16:00"), at(2, "09:00", "10:00"), at(1, "09:00", "15:00")]],
  ])("AC-06: rejects intervals of a day that overlap (%s)", (_, intervals) => {
    expect(messages(intervals)).toEqual(["Hay horarios que se superponen."]);
  });

  it("keeps contiguous intervals apart", () => {
    const intervals = [at(1, "09:00", "10:00"), at(1, "10:00", "11:00")];
    expect(scheduleSchema.parse(intervals)).toEqual(intervals);
  });

  it("allows the same hours on different days", () => {
    expect(scheduleSchema.safeParse([at(1, "09:00", "10:00"), at(2, "09:00", "10:00")]).success).toBe(true);
  });

  it("accepts an empty week", () => {
    expect(scheduleSchema.parse([])).toEqual([]);
  });

  it("sorts by day and start", () => {
    expect(
      scheduleSchema.parse([at(3, "08:00", "09:00"), at(1, "15:00", "16:00"), at(1, "09:00", "10:00")]),
    ).toEqual([at(1, "09:00", "10:00"), at(1, "15:00", "16:00"), at(3, "08:00", "09:00")]);
  });

  it("rejects more than 500 intervals", () => {
    const minute = (index: number) =>
      `${String(Math.floor(index / 60)).padStart(2, "0")}:${String(index % 60).padStart(2, "0")}`;
    const intervals = Array.from({ length: 501 }, (_, index) => at(1, minute(index), minute(index + 1)));
    expect(scheduleSchema.safeParse(intervals.slice(1)).success).toBe(true);
    expect(scheduleSchema.safeParse(intervals).success).toBe(false);
  });
});

describe("weekStartSchema", () => {
  it("accepts a Monday", () => {
    expect(weekStartSchema.safeParse("2027-01-04").success).toBe(true);
  });

  it.each(["2027-01-05", "2027-01-03", "2027-02-29", "2027-1-4", "2027-01-04T00:00:00Z", ""])(
    "AC-03: rejects %j",
    (invalid) => {
      expect(weekStartSchema.safeParse(invalid).success).toBe(false);
    },
  );
});

describe("saveWeeksSchema", () => {
  const week = (weekStart: string, revision = 0) => ({ weekStart, revision });
  const mondays = ["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01"];
  const input = {
    professionalId: "3f2b8c1e-9d4a-4e6b-8a7c-1b2d3e4f5a6b",
    intent: "submit",
    intervals: [at(2, "09:00", "10:00"), at(1, "09:00", "10:00")],
    weeks: [week(mondays[0], 3)],
  };

  it("sorts the intervals", () => {
    expect(saveWeeksSchema.parse(input)).toEqual({ ...input, intervals: input.intervals.toReversed() });
  });

  it("accepts 4 weeks, an empty schedule and a draft of one week", () => {
    const weeks = mondays.slice(0, 4).map((monday) => week(monday));
    expect(saveWeeksSchema.safeParse({ ...input, weeks, intervals: [] }).success).toBe(true);
    expect(saveWeeksSchema.safeParse({ ...input, intent: "draft" }).success).toBe(true);
  });

  it.each([
    ["no weeks", { weeks: [] }],
    ["more than 4 weeks", { weeks: mondays.map((monday) => week(monday)) }],
    ["a repeated week", { weeks: [week(mondays[0]), week(mondays[0], 1)] }],
    ["a draft of two weeks", { intent: "draft", weeks: [week(mondays[0]), week(mondays[1])] }],
    ["a week that is not a Monday", { weeks: [week("2027-01-05")] }],
    ["a negative revision", { weeks: [week(mondays[0], -1)] }],
    ["a fractional revision", { weeks: [week(mondays[0], 1.5)] }],
    ["an extra key in a week", { weeks: [{ ...week(mondays[0]), status: "draft" }] }],
    ["an invalid interval", { intervals: [at(1, "10:00", "09:00")] }],
    ["overlapping intervals", { intervals: [at(1, "09:00", "11:00"), at(1, "10:00", "12:00")] }],
    ["an incomplete interval", { intervals: [{ weekday: 1, start: "09:00" }] }],
    ["an unknown intent", { intent: "delete" }],
    ["a foreign id format", { professionalId: "user_123" }],
    ["an extra key", { actorId: "someone" }],
  ])("AC-03: rejects %s", (_, invalid) => {
    expect(saveWeeksSchema.safeParse({ ...input, ...invalid }).success).toBe(false);
  });
});
