import { describe, expect, it } from "vitest";
import { intervalSchema, saveScheduleSchema, scheduleSchema } from "./availability.schema";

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

describe("saveScheduleSchema", () => {
  const input = {
    professionalId: "3f2b8c1e-9d4a-4e6b-8a7c-1b2d3e4f5a6b",
    intervals: [at(2, "09:00", "10:00"), at(1, "09:00", "10:00")],
    expected: [at(5, "09:00", "10:00"), at(4, "09:00", "10:00")],
  };

  it("sorts both the new week and the loaded one", () => {
    expect(saveScheduleSchema.parse(input)).toEqual({
      ...input,
      intervals: [input.intervals[1], input.intervals[0]],
      expected: [input.expected[1], input.expected[0]],
    });
  });

  it.each([
    { professionalId: "user_123" },
    { intervals: [at(1, "10:00", "09:00")] },
    { expected: undefined },
    { actorId: "someone" },
  ])("rejects %j", (invalid) => {
    expect(saveScheduleSchema.safeParse({ ...input, ...invalid }).success).toBe(false);
  });
});
