import type { Schedule, StoredWeek, Suggestion } from "../types/availability.types";

// Weeks run Monday to Saturday (RN-24) and are identified by their Monday as YYYY-MM-DD. Dates are calculated in UTC,
// so the zone of the machine never matters.
const DAY = 24 * 60 * 60 * 1000;
export const OPEN_WEEKS = 4;
const PAST_WEEKS = 8;
const USUAL_SAMPLE = 4;

const limaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const toTime = (date: string) => Date.parse(`${date}T00:00:00Z`);

export const addDays = (date: string, days: number) => new Date(toTime(date) + days * DAY).toISOString().slice(0, 10);

export const isMonday = (date: string) => new Date(toTime(date)).getUTCDay() === 1;

const shortMonth = new Intl.DateTimeFormat("es-PE", { month: "short", timeZone: "UTC" });

// «5 ene».
export const dayLabel = (date: string) =>
  `${Number(date.slice(8))} ${shortMonth.format(toTime(date)).replace(".", "").toLowerCase()}`;

// «4 al 9 ene», or «28 dic al 2 ene» across months.
export function weekRange(weekStart: string) {
  const end = addDays(weekStart, 5);
  const sameMonth = end.slice(5, 7) === weekStart.slice(5, 7);
  return `${sameMonth ? Number(weekStart.slice(8)) : dayLabel(weekStart)} al ${dayLabel(end)}`;
}

// RN-02: the previous Friday at 18:00 in Lima, which is UTC-5 all year.
export const getWeekDeadline = (weekStart: string) => new Date(`${addDays(weekStart, -3)}T18:00:00-05:00`);

export const isWeekOpen = (weekStart: string, now: Date) => now < getWeekDeadline(weekStart);

const getCurrentWeek = (now: Date) => {
  const today = limaDate.format(now);
  return addDays(today, -((new Date(toTime(today)).getUTCDay() + 6) % 7));
};

// RN-03: from the current week to the last of the 4 open ones, which includes an already expired next week.
export function getShownWeeks(now: Date): string[] {
  const current = getCurrentWeek(now);
  const next = addDays(current, 7);
  const count = (isWeekOpen(next, now) ? 1 : 2) + OPEN_WEEKS;
  return Array.from({ length: count }, (_, index) => addDays(current, index * 7));
}

// RN-36: the weeks right before the current one, oldest first. Nobody can write them.
export function getPastWeeks(now: Date): string[] {
  const current = getCurrentWeek(now);
  return Array.from({ length: PAST_WEEKS }, (_, index) => addDays(current, (index - PAST_WEEKS) * 7));
}

// RN-04 and RN-05: the shown weeks an actor may save. Only a late load reaches the expired ones.
export const getWritableWeeks = (now: Date, canLoadLate: boolean) =>
  getShownWeeks(now).filter((weekStart) => canLoadLate || isWeekOpen(weekStart, now));

// Most recent first. ISO dates compare as strings.
const submittedBefore = (weekStart: string, stored: StoredWeek[]) =>
  stored
    .filter((week) => week.status === "submitted" && week.weekStart < weekStart)
    .toSorted((a, b) => b.weekStart.localeCompare(a.weekStart));

export function getPreviousWeek(weekStart: string, stored: StoredWeek[]): Suggestion<string> | null {
  const [latest] = submittedBefore(weekStart, stored);
  return latest ? { intervals: latest.intervals, from: latest.weekStart } : null;
}

// Sunday is not worked (RN-24): a stored one is neither shown nor sent again.
export const workdays = (schedule: Schedule) => schedule.filter((block) => block.weekday <= 6);

// Equal for the same intervals in any order.
export const scheduleKey = (intervals: Schedule) =>
  intervals
    .map(({ weekday, start, end }) => `${weekday} ${start} ${end}`)
    .sort()
    .join();

// RN-10: the most repeated of the last 4 submitted weeks, else the recurring schedule, else nothing.
export function getUsualSchedule(
  weekStart: string,
  stored: StoredWeek[],
  recurring: Schedule,
): Suggestion<string | "recurring"> | null {
  const sample = submittedBefore(weekStart, stored).slice(0, USUAL_SAMPLE);
  if (sample.length === 0) {
    return recurring.length > 0 ? { intervals: recurring, from: "recurring" } : null;
  }
  const keys = sample.map((week) => scheduleKey(week.intervals));
  const counts = keys.map((key) => keys.filter((other) => other === key).length);
  // The first maximum is the most recent one.
  const usual = sample[counts.indexOf(Math.max(...counts))];
  return { intervals: usual.intervals, from: usual.weekStart };
}
