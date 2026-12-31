import { scheduleSchema } from "../schemas/availability.schema";
import type { Interval, Schedule } from "../types/availability.types";

// Pure editing rules of the week calendar (RN-12, RN-14 to RN-16, RN-25). Times are minutes from 00:00.
// A block is identified by its value. Blocks an edit does not touch keep their reference, and an edit that
// changes nothing returns the very same schedule.

export type Range = { from: number; to: number };

export type DayChange = {
  weekday: number;
  added: Interval[];
  removed: Interval[];
  modified: { from: Interval; to: Interval }[];
};

// Monday is 1.
export const WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
export const shortDay = (name: string) => name.charAt(0).toUpperCase() + name.slice(1, 3);

export const STEP = 20;
const TURN = 40;
export const DAY_END = 23 * 60 + 59;

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

export const toClock = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, "0")).join(":");

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const snap = (minutes: number) => Math.round(minutes / STEP) * STEP;
const toBlock = (weekday: number, start: number, end: number): Interval => ({
  weekday,
  start: toClock(start),
  end: toClock(end),
});

export const sameBlock = (a: Interval, b: Interval) =>
  a.weekday === b.weekday && a.start === b.start && a.end === b.end;
// Contiguous blocks do not overlap. The day is not compared.
const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;
const ofDay = (schedule: Schedule, weekday: number) => schedule.filter((block) => block.weekday === weekday);

export const removeBlock = (schedule: Schedule, block: Interval): Schedule =>
  schedule.filter((other) => !sameBlock(other, block));

// RN-15: the sorted week, or null when the schema rejects it.
function toSchedule(blocks: Interval[]): Schedule | null {
  const sorted = blocks.toSorted((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start));
  return scheduleSchema.safeParse(sorted).success ? sorted : null;
}

const replace = (schedule: Schedule, block: Interval, next: Interval) =>
  sameBlock(block, next) ? schedule : toSchedule([...removeBlock(schedule, block), next]);

// `anchor` is where the pointer went down and `pointer` where it is. Both equal means a click.
export function createBlock(schedule: Schedule, weekday: number, anchor: number, pointer: number): Schedule | null {
  const from = clamp(anchor, 0, DAY_END);
  const to = clamp(pointer, 0, DAY_END);
  const day = ofDay(schedule, weekday).map((block) => ({ start: toMinutes(block.start), end: toMinutes(block.end) }));
  if (day.some((block) => block.start <= from && from < block.end)) return null;

  // The free gap around the anchor.
  const gapStart = Math.max(0, ...day.filter((block) => block.end <= from).map((block) => block.end));
  const gapEnd = Math.min(DAY_END, ...day.filter((block) => block.start > from).map((block) => block.start));

  const first = Math.floor(Math.min(from, to) / STEP) * STEP;
  const last = anchor === pointer ? first + TURN : Math.ceil(Math.max(from, to) / STEP) * STEP;
  const start = Math.max(first, gapStart);
  const end = Math.min(last, gapEnd);
  // The last step of the day is one minute short of the minimum.
  const longEnough = end - start >= STEP || (end === DAY_END && start <= DAY_END + 1 - STEP);
  return longEnough ? toSchedule([...schedule, toBlock(weekday, start, end)]) : null;
}

// Where a move would leave the block, overlapping or not: the drag preview needs it.
export function moveTarget(block: Interval, weekday: number, delta: number): Interval {
  const start = toMinutes(block.start);
  const duration = toMinutes(block.end) - start;
  const shift = snap(delta);
  // Only what moves is snapped: a change of day alone keeps the minutes.
  const next = clamp(shift === 0 ? start : snap(start + shift), 0, DAY_END - duration);
  return toBlock(clamp(weekday, 1, 7), next, next + duration);
}

export const moveBlock = (schedule: Schedule, block: Interval, weekday: number, delta: number): Schedule | null =>
  replace(schedule, block, moveTarget(block, weekday, delta));

// Stops at the neighbour and at one step, so it never overlaps.
export function resizeBlock(schedule: Schedule, block: Interval, edge: "start" | "end", delta: number): Schedule {
  const shift = snap(delta);
  if (shift === 0) return schedule;

  const start = toMinutes(block.start);
  const end = toMinutes(block.end);
  const others = ofDay(removeBlock(schedule, block), block.weekday);
  let next: Interval;
  if (edge === "end") {
    const limit = Math.min(DAY_END, ...others.map((other) => toMinutes(other.start)).filter((time) => time >= end));
    // A block already shorter than the minimum is not grown by shrinking it.
    next = toBlock(block.weekday, start, clamp(snap(end + shift), Math.min(start + STEP, end), limit));
  } else {
    const limit = Math.max(0, ...others.map((other) => toMinutes(other.end)).filter((time) => time <= start));
    const latest = end === DAY_END ? DAY_END + 1 - STEP : end - STEP;
    next = toBlock(block.weekday, clamp(snap(start + shift), limit, Math.max(latest, start)), end);
  }
  return replace(schedule, block, next) ?? schedule;
}

// The editor: any minute is valid, and what cannot be applied says why.
export function updateBlock(
  schedule: Schedule,
  block: Interval,
  next: Interval,
): { schedule: Schedule } | { error: "incomplete" | "order" | "overlap" } {
  if (!next.start || !next.end) return { error: "incomplete" };
  if (next.end <= next.start) return { error: "order" };
  const updated = replace(schedule, block, next);
  return updated ? { schedule: updated } : { error: "overlap" };
}

// RN-25: a turn at 10:00 on an empty day, else after the latest block. One that would end after 13:00 goes to
// 15:00 when nothing reaches past that time. Null when the day is full.
export function addDefaultBlock(schedule: Schedule, weekday: number): Schedule | null {
  const ends = ofDay(schedule, weekday).map((block) => toMinutes(block.end));
  const next = ends.length > 0 ? Math.max(...ends) : 10 * 60;
  const start = next + TURN > 13 * 60 && next <= 15 * 60 ? 15 * 60 : next;
  if (start >= DAY_END) return null;
  return toSchedule([...schedule, toBlock(weekday, start, Math.min(start + TURN, DAY_END))]);
}

// RN-12: replaces the target days. An empty day is not copied.
export function copyDay(schedule: Schedule, from: number, to: number[]): Schedule {
  const source = ofDay(schedule, from);
  const days = to.filter((weekday) => weekday !== from);
  if (source.length === 0 || days.length === 0) return schedule;
  const kept = schedule.filter((block) => !days.includes(block.weekday));
  const copies = days.flatMap((weekday) => source.map((block) => ({ ...block, weekday })));
  return toSchedule([...kept, ...copies]) ?? schedule;
}

// The target days where a copy of the block would overlap.
export const overlappingDays = (schedule: Schedule, block: Interval, to: number[]): number[] =>
  to.filter(
    (weekday) =>
      weekday !== block.weekday &&
      ofDay(schedule, weekday).some((other) => overlaps(block, other)),
  );

// RN-12: adds the block to every target day, or to none.
export function copyBlock(schedule: Schedule, block: Interval, to: number[]): Schedule | null {
  const copies = to.filter((weekday) => weekday !== block.weekday).map((weekday) => ({ ...block, weekday }));
  return copies.length === 0 ? schedule : toSchedule([...schedule, ...copies]);
}

// RN-16: 07:00 to 21:00, widened to whole hours so every block is seen.
export function visibleRange(schedule: Schedule, fullDay: boolean): Range {
  if (fullDay) return { from: 0, to: 24 * 60 };
  return {
    from: Math.min(7 * 60, ...schedule.map((block) => Math.floor(toMinutes(block.start) / 60) * 60)),
    to: Math.max(21 * 60, ...schedule.map((block) => Math.ceil(toMinutes(block.end) / 60) * 60)),
  };
}

// The blocks of a day in `schedule` that are not in `other`, by start time.
const missingFrom = (other: Schedule, schedule: Schedule, weekday: number) =>
  ofDay(schedule, weekday)
    .filter((block) => !other.some((candidate) => sameBlock(candidate, block)))
    .toSorted((a, b) => a.start.localeCompare(b.start));

// RN-31: only the days that differ, from Monday. A removed and an added block that overlap are one modified block,
// each paired once, by start time.
export function diffSchedule(before: Schedule, after: Schedule): DayChange[] {
  return WEEKDAYS.map((_, index) => {
    const weekday = index + 1;
    const added = missingFrom(before, after, weekday);
    const removed: Interval[] = [];
    const modified: DayChange["modified"] = [];
    for (const from of missingFrom(after, before, weekday)) {
      const match = added.findIndex((to) => overlaps(from, to));
      if (match === -1) removed.push(from);
      else modified.push({ from, to: added.splice(match, 1)[0] });
    }
    return { weekday, added, removed, modified };
  }).filter((day) => day.added.length + day.removed.length + day.modified.length > 0);
}
