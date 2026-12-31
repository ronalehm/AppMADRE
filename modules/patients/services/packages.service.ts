import "server-only";
import { getDb } from "@/lib/db";
import { countUsedSessions, packagesInProgress } from "../utils/packageRules";
import type {
  PackageBilling,
  PackageSummary,
  PatientPackages,
  SchedulePackage,
  ScheduleSession,
} from "../types/patients.types";

// Callers check `patients:manage` and validate the input first; database errors propagate to them.

type SummaryRow = {
  id: string;
  patient_id: string;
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
    select p.id, p.patient_id, p.billing, p.total_sessions,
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
      const own = rows.filter((row) => row.patient_id === patientId);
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

  return rows.map(({ id, imported, billing, total_sessions, frequency_per_week, sessions }) => ({
    id,
    imported,
    billing,
    totalSessions: total_sessions,
    frequencyPerWeek: frequency_per_week,
    sessions,
  }));
}
