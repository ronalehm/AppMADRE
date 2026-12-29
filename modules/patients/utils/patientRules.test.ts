import { afterEach, describe, expect, it, vi } from "vitest";
import { classifyAge, patientAge, todayInLima } from "./patientRules";

afterEach(() => vi.useRealTimers());

describe("patientAge and classifyAge", () => {
  const today = "2026-06-15";

  it("is an adult on the 18th birthday", () => {
    const age = patientAge("2008-06-15", today);
    expect(age).toBe(18);
    expect(classifyAge(age)).toBe("adult");
  });

  it("is a minor the day before turning 18", () => {
    const age = patientAge("2008-06-16", today);
    expect(age).toBe(17);
    expect(classifyAge(age)).toBe("minor");
  });

  it("is 0 when born today", () => {
    expect(patientAge(today, today)).toBe(0);
  });

  it.each([
    ["2026-02-28", 17],
    ["2026-03-01", 18],
    ["2028-02-28", 19],
    ["2028-02-29", 20],
  ])("counts the age of someone born on 29 February on %s as %i", (day, age) => {
    expect(patientAge("2008-02-29", day)).toBe(age);
  });

  it("uses today in Lima by default", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-15T03:00:00Z"));
    expect(patientAge("2008-06-15")).toBe(17);
  });
});

describe("todayInLima", () => {
  it.each([
    ["2026-01-01T04:59:59Z", "2025-12-31"],
    ["2026-01-01T05:00:00Z", "2026-01-01"],
  ])("returns the Lima date for %s", (instant, day) => {
    expect(todayInLima(new Date(instant))).toBe(day);
  });
});
