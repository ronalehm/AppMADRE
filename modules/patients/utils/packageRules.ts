import type { SchedulePackage, SessionStatus } from "../types/patients.types";

type WithStatus = { status: SessionStatus };
type PackageTerms = Pick<SchedulePackage, "billing" | "totalSessions">;
type TrackedPackage = PackageTerms & Pick<SchedulePackage, "imported"> & { sessions: readonly WithStatus[] };

// RN-09: a missed session is consumed too; the other statuses do not count.
export function countUsedSessions(sessions: readonly WithStatus[]): number {
  return sessions.filter(({ status }) => status === "attended" || status === "missed").length;
}

// The "used / total" of a package; only one billed per session has no total.
export function usageText({ totalSessions, used }: { totalSessions: number | null; used: number }): string {
  if (totalSessions === null) return `${used} ${used === 1 ? "usada" : "usadas"}`;
  return `${used} / ${totalSessions} usadas`;
}

// RN-06 for imported packages; RN-37 adds two more cases for those created in the app.
function isInProgress({ imported, billing, totalSessions, sessions }: TrackedPackage): boolean {
  if (sessions.some(({ status }) => status === "pending")) return true;
  if (imported) return false;
  if (billing === "per_session" || totalSessions === null) return sessions.length === 0;
  return sessions.filter(({ status }) => status !== "rescheduled").length < totalSessions;
}

// Every package in progress; if there is none, only the last one.
// `packages` are all those of one patient, oldest first.
export function packagesInProgress<T extends TrackedPackage>(packages: readonly T[]): T[] {
  const inProgress = packages.filter(isInProgress);
  return inProgress.length > 0 ? inProgress : packages.slice(-1);
}

// RN-31: creating a package (`previous` null), raising its total or changing its billing.
export function packageRequiresPayment(previous: PackageTerms | null, next: PackageTerms): boolean {
  if (previous === null || previous.billing !== next.billing) return true;
  return (next.totalSessions ?? 0) > (previous.totalSessions ?? 0);
}
