import "server-only";
import { getDb } from "@/lib/db";
import { countUsedSessions, packageRequiresPayment, packagesInProgress } from "../utils/packageRules";
import type {
  CreatePackageInput,
  FailureReason,
  PackageBilling,
  PackageSummary,
  PatientPackages,
  SchedulePackage,
  ScheduleSession,
  UpdatePackageInput,
} from "../types/patients.types";

// Callers check `patients:manage` and validate the input first; database errors propagate to them.

type SummaryRow = {
  id: string;
  patient_id: string;
  imported: boolean;
  billing: PackageBilling;
  total_sessions: number | null;
  sessions: Pick<ScheduleSession, "status" | "therapy">[];
};

type ScheduleRow = {
  id: string;
  imported: boolean;
  billing: PackageBilling;
  total_sessions: number | null;
  frequency_per_week: number | null;
  version: string;
  sessions: ScheduleSession[];
};

function toSummary({ id, billing, total_sessions, sessions }: SummaryRow): PackageSummary {
  const therapies = sessions.map(({ therapy }) => therapy).filter((therapy) => therapy !== null);
  return {
    id,
    billing,
    totalSessions: total_sessions,
    used: countUsedSessions(sessions),
    therapies: [...new Set(therapies)],
  };
}

// One query for the whole page of patients. Every requested id has an entry in the result.
export async function listPatientPackages(patientIds: string[]): Promise<Map<string, PatientPackages>> {
  if (patientIds.length === 0) return new Map();

  const sql = getDb();
  const rows = (await sql`
    select p.id, p.patient_id, p.source is not null as imported, p.billing, p.total_sessions,
      coalesce(
        json_agg(json_build_object('status', s.status, 'therapy', s.therapy) order by s.position)
          filter (where s.id is not null),
        '[]'::json
      ) as sessions
    from patient_packages p
    left join package_sessions s on s.package_id = p.id
    where p.patient_id = any(${patientIds}::uuid[])
    group by p.id
    order by p.created_at, p.id
  `) as SummaryRow[];

  return new Map(
    patientIds.map((patientId) => {
      const own = rows
        .filter((row) => row.patient_id === patientId)
        .map((row) => ({ ...row, totalSessions: row.total_sessions }));
      return [patientId, { packages: packagesInProgress(own).map(toSummary), hasPackages: own.length > 0 }];
    }),
  );
}

// RN-39: without `includeNotes` the notes never leave the database.
export async function getPatientSchedule({
  patientId,
  includeNotes,
}: {
  patientId: string;
  includeNotes: boolean;
}): Promise<SchedulePackage[]> {
  const sql = getDb();
  // Dates and times are read as text, so no time zone shifts them. Ascending order leaves nulls last.
  const rows = (await sql`
    select p.id, p.source is not null as imported, p.billing, p.total_sessions, p.frequency_per_week,
      md5(p::text) as version,
      coalesce(
        json_agg(json_build_object(
          'id', s.id,
          'sessionDate', s.session_date::text,
          'startTime', to_char(s.start_time, 'HH24:MI'),
          'timeText', s.time_text,
          'therapy', s.therapy,
          'status', s.status,
          'therapist', s.therapist,
          'professionalId', s.professional_id,
          'notes', case when ${includeNotes}::boolean then s.notes end
        ) order by s.session_date, s.start_time, s.position) filter (where s.id is not null),
        '[]'::json
      ) as sessions
    from patient_packages p
    left join package_sessions s on s.package_id = p.id
    where p.patient_id = ${patientId}::uuid
    group by p.id
    order by p.created_at, p.id
  `) as ScheduleRow[];

  return rows.map(({ id, imported, billing, total_sessions, frequency_per_week, version, sessions }) => ({
    id,
    imported,
    billing,
    totalSessions: total_sessions,
    frequencyPerWeek: frequency_per_week,
    version,
    sessions,
  }));
}

// Writes take the patient's advisory lock, then run one statement that checks, writes and records the
// history (RN-30). ReadCommitted lets that statement see what the previous holder of the lock committed.
const READ_COMMITTED = { isolationLevel: "ReadCommitted" } as const;

export async function createPackage(input: CreatePackageInput, actorId: string): Promise<FailureReason | null> {
  const { patientId, billing, totalSessions, frequencyPerWeek, paymentVerified } = input;
  if (packageRequiresPayment(null, input) && !paymentVerified) return "paymentRequired"; // RN-31

  const sql = getDb();
  const [, written] = (await sql.transaction(
    [
      sql`select pg_advisory_xact_lock(hashtextextended(${patientId}::uuid::text, 0))`,
      sql`
        with created as (
          insert into patient_packages (patient_id, billing, total_sessions, frequency_per_week)
          select person_id, ${billing}, ${totalSessions}::int, ${frequencyPerWeek}::int
          from patients where person_id = ${patientId}::uuid
          returning *
        )
        insert into patient_changes (patient_id, actor_id, before, after)
        select c.patient_id, ${actorId}, null,
          jsonb_build_object('entity', 'package', 'row', to_jsonb(c), 'paymentVerified', true)
        from created c
        returning patient_id
      `,
    ],
    READ_COMMITTED,
  )) as [unknown, unknown[]];

  if (written.length === 0) throw new Error("Patient not found");
  return null;
}

type StoredPackage = {
  billing: PackageBilling;
  total_sessions: number | null;
  frequency_per_week: number | null;
  version: string;
};

export async function updatePackage(input: UpdatePackageInput, actorId: string): Promise<FailureReason | null> {
  const { packageId, version, billing, totalSessions, frequencyPerWeek, paymentVerified } = input;
  const sql = getDb();

  // The write below only applies to this same version, so what is decided here still holds there (RN-36).
  const [stored] = (await sql`
    select p.billing, p.total_sessions, p.frequency_per_week, md5(p::text) as version
    from patient_packages p
    where p.id = ${packageId}::uuid
  `) as StoredPackage[];
  if (!stored) throw new Error("Package not found");
  if (stored.version !== version) return "stale";

  const previous = { billing: stored.billing, totalSessions: stored.total_sessions };
  const unchanged =
    previous.billing === billing &&
    previous.totalSessions === totalSessions &&
    stored.frequency_per_week === frequencyPerWeek;
  if (unchanged) return null;
  if (packageRequiresPayment(previous, input) && !paymentVerified) return "paymentRequired";

  const [, [result]] = (await sql.transaction(
    [
      sql`select pg_advisory_xact_lock(hashtextextended(patient_id::text, 0)) from patient_packages where id = ${packageId}::uuid`,
      sql`
        with previous as (
          select * from patient_packages p
          where p.id = ${packageId}::uuid and md5(p::text) = ${version}
          for update
        ), scheduled as (
          select count(*) as total from package_sessions
          where package_id = ${packageId}::uuid and status <> 'rescheduled'
        ), updated as (
          update patient_packages p
          set billing = ${billing}, total_sessions = ${totalSessions}::int, frequency_per_week = ${frequencyPerWeek}::int
          from previous b, scheduled s
          where p.id = b.id and (${totalSessions}::int is null or ${totalSessions}::int >= s.total)
          returning p.*
        ), history as (
          insert into patient_changes (patient_id, actor_id, before, after)
          select u.patient_id, ${actorId},
            jsonb_build_object('entity', 'package', 'row', to_jsonb(b)),
            jsonb_build_object('entity', 'package', 'row', to_jsonb(u), 'paymentVerified', ${paymentVerified}::boolean)
          from updated u
          join previous b on b.id = u.id
          returning patient_id
        )
        select exists (select 1 from previous) as current, exists (select 1 from history) as saved
      `,
    ],
    READ_COMMITTED,
  )) as [unknown, { current: boolean; saved: boolean }[]];

  if (!result.current) return "stale";
  return result.saved ? null : "totalBelowSessions"; // RN-32
}
