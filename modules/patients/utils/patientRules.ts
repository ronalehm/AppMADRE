import type { Patient } from "../types/patients.types";

const ADULT_AGE = 18;

// en-CA formats as YYYY-MM-DD.
const limaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// RN-06: "today" is the date in Lima, whatever the server's time zone.
export function todayInLima(now = new Date()): string {
  return limaDate.format(now);
}

// Both dates are YYYY-MM-DD. Comparing "MM-DD" makes someone born on 29 February
// have their birthday on 1 March in common years.
export function patientAge(birthDate: string, today = todayInLima()): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

export function classifyAge(age: number): Patient["classification"] {
  return age >= ADULT_AGE ? "adult" : "minor";
}
