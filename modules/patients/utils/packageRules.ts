import type { SessionStatus } from "../types/patients.types";

type WithStatus = { status: SessionStatus };

// RN-09: a missed session is consumed too; the other statuses do not count.
export function countUsedSessions(sessions: readonly WithStatus[]): number {
  return sessions.filter(({ status }) => status === "attended" || status === "missed").length;
}

// RN-06: every package with a pending session; if there is none, only the last one.
// `packages` are all those of one patient, oldest first.
export function packagesInProgress<T extends { sessions: readonly WithStatus[] }>(packages: readonly T[]): T[] {
  const pending = packages.filter(({ sessions }) => sessions.some(({ status }) => status === "pending"));
  return pending.length > 0 ? pending : packages.slice(-1);
}
