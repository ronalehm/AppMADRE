import { z } from "zod";

// Local time of the center, 00:00 to 23:59. Zero padded, so comparing the strings compares the times.
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

// Monday is 1. An interval never crosses midnight.
export const intervalSchema = z
  .strictObject({ weekday: z.number().int().min(1).max(7), start: time, end: time })
  .refine(({ start, end }) => end > start, "La hora de fin debe ser posterior a la de inicio.");

type Interval = z.output<typeof intervalSchema>;

const byDayAndStart = (a: Interval, b: Interval) => a.weekday - b.weekday || a.start.localeCompare(b.start);

// Contiguous intervals do not overlap and stay separate.
const hasOverlap = (intervals: Interval[]) =>
  intervals
    .toSorted(byDayAndStart)
    .some((next, index, sorted) => next.weekday === sorted[index - 1]?.weekday && next.start < sorted[index - 1].end);

// The whole week. The output is always sorted, so two equal weeks are stored and compared the same way.
export const scheduleSchema = z
  .array(intervalSchema)
  .max(500)
  .refine((intervals) => !hasOverlap(intervals), "Hay horarios que se superponen.")
  .transform((intervals) => intervals.toSorted(byDayAndStart));

export const saveScheduleSchema = z.strictObject({
  professionalId: z.uuid(),
  intervals: scheduleSchema,
  expected: scheduleSchema, // what the screen loaded
});
