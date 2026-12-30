import { z } from "zod";
import { isMonday } from "../utils/weeks";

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

export const weekStartSchema = z.iso.date().refine(isMonday, "La semana debe empezar en lunes.");

// revision 0 means the week had no record when the screen loaded it.
export const saveWeeksSchema = z
  .strictObject({
    professionalId: z.uuid(),
    intent: z.enum(["draft", "submit"]),
    intervals: scheduleSchema,
    weeks: z
      .array(z.strictObject({ weekStart: weekStartSchema, revision: z.number().int().min(0) }))
      .min(1)
      .max(4),
  })
  .refine(({ weeks }) => new Set(weeks.map((week) => week.weekStart)).size === weeks.length, "Hay semanas repetidas.")
  .refine(({ intent, weeks }) => intent !== "draft" || weeks.length === 1, "Un borrador admite una sola semana.");
