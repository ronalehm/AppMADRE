import "server-only";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { scheduleSchema, templateSchema } from "../schemas/availability.schema";
import type {
  Professional,
  SaveTemplatesInput,
  SaveWeeksInput,
  Schedule,
  StoredWeek,
  TemplateSet,
  WeekState,
} from "../types/availability.types";
import {
  getPastWeeks,
  getPreviousWeek,
  getShownWeeks,
  getUsualSchedule,
  getWeekDeadline,
  getWritableWeeks,
} from "../utils/weeks";

// An error the user can act on; anything else is shown with a generic message.
export class AvailabilityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AvailabilityError";
  }
}

const STALE_SCHEDULE = "El horario cambió mientras tanto. Recarga la página.";
const REJECTED = "No se pudo completar la acción. Inténtalo de nuevo.";

// RN-01, over app_users. A constant, never user input: it goes into the query as SQL text.
const IS_PROFESSIONAL =
  "status <> 'revoked' and (role = 'psychologist' or (is_psychologist and role in ('reception', 'admin', 'superadmin')))";

type ProfessionalRow = { id: string; first_name: string | null; last_name: string | null; email: string };

// Only the id and the name leave the server.
function toProfessional({ id, first_name, last_name, email }: ProfessionalRow): Professional {
  return { id, name: [first_name, last_name].filter(Boolean).join(" ") || email };
}

export async function listProfessionals(): Promise<Professional[]> {
  const sql = getDb();
  const rows = (await sql`
    select id, first_name, last_name, email from app_users where ${sql.unsafe(IS_PROFESSIONAL)}
  `) as ProfessionalRow[];

  return rows.map(toProfessional).sort((a, b) => a.name.localeCompare(b.name, "es"));
}

// The id can come from the URL, so a malformed one is just not a professional.
export async function getProfessional(id: string): Promise<Professional | null> {
  if (!z.uuid().safeParse(id).success) return null;

  const sql = getDb();
  const [row] = (await sql`
    select id, first_name, last_name, email from app_users where id = ${id} and ${sql.unsafe(IS_PROFESSIONAL)}
  `) as ProfessionalRow[];

  return row ? toProfessional(row) : null;
}

export async function getSchedule(professionalId: string): Promise<Schedule> {
  const sql = getDb();
  const [row] = await sql`select intervals from availability_schedules where professional_id = ${professionalId}`;

  return scheduleSchema.parse(row?.intervals ?? []);
}

type WeekRow = {
  week_start: string;
  intervals: unknown;
  status: StoredWeek["status"];
  revision: number;
  submitted_at: Date | null; // set only when submitted (0013)
};

// The past weeks (RN-36) and the shown ones (RN-03), with what is stored and, except in the past, suggested (RN-10).
export async function getPlanningWeeks(professionalId: string, now: Date, canLoadLate: boolean): Promise<WeekState[]> {
  const sql = getDb();
  const shown = getShownWeeks(now);
  const [rows, recurring] = await Promise.all([
    sql`
      select week_start::text as week_start, intervals, status, revision, submitted_at from availability_weeks
      where professional_id = ${professionalId} and week_start <= ${shown[shown.length - 1]}
    ` as unknown as Promise<WeekRow[]>,
    getSchedule(professionalId),
  ]);
  const stored = rows.map((row) => ({
    weekStart: row.week_start,
    status: row.status,
    revision: row.revision,
    intervals: scheduleSchema.parse(row.intervals),
    submittedAt: row.submitted_at?.toISOString() ?? null,
  }));
  const writable = getWritableWeeks(now, canLoadLate);
  const past = getPastWeeks(now);

  return [...past, ...shown].map((weekStart) => {
    const week = stored.find((other) => other.weekStart === weekStart);
    const isPast = past.includes(weekStart);
    return {
      weekStart,
      deadline: getWeekDeadline(weekStart).toISOString(),
      status: week?.status ?? "none",
      revision: week?.revision ?? 0,
      intervals: week?.intervals ?? [],
      usual: isPast ? null : getUsualSchedule(weekStart, stored, recurring),
      previous: isPast ? null : getPreviousWeek(weekStart, stored),
      locked: !writable.includes(weekStart),
      submittedAt: week?.submittedAt ?? null,
      past: isPast,
    };
  });
}

// A single statement: all the weeks and their history are saved or none (RN-07 to RN-09). Nothing is
// written unless every week is still at its loaded revision. A simultaneous save passes that check but
// is skipped by the `on conflict` condition, and the final division by zero then aborts the statement.
// The caller decides which weeks the actor may write (RN-03 to RN-05).
export async function saveWeeks(
  { professionalId, intent, intervals, weeks }: SaveWeeksInput,
  actorId: string,
): Promise<void> {
  const sql = getDb();
  const status = intent === "submit" ? "submitted" : "draft";
  let result;
  try {
    [result] = await sql`
      with professional as (
        select id from app_users where id = ${professionalId} and ${sql.unsafe(IS_PROFESSIONAL)}
      ), requested as (
        select "weekStart" as week_start, revision
        from jsonb_to_recordset(${JSON.stringify(weeks)}::jsonb) as week("weekStart" date, revision integer)
      ), previous as (
        select week_start, intervals, status, revision from availability_weeks
        where professional_id = ${professionalId} and week_start in (select week_start from requested)
      ), checked as (
        select exists (select 1 from professional) as professional,
          not exists (
            select 1 from requested left join previous using (week_start)
            where coalesce(previous.revision, 0) <> requested.revision) as fresh,
          not (${status}::text = 'draft' and exists (select 1 from previous where status = 'submitted')) as allowed
      ), saved as (
        insert into availability_weeks
          (professional_id, week_start, intervals, status, revision, submitted_at, submitted_by)
        select professional.id, requested.week_start, ${JSON.stringify(intervals)}::jsonb, ${status}::text,
          requested.revision + 1,
          case when ${status}::text = 'submitted' then now() end,
          case when ${status}::text = 'submitted' then ${actorId}::text end
        from professional, requested, checked
        where checked.fresh and checked.allowed
        order by requested.week_start
        on conflict (professional_id, week_start) do update set
          intervals = excluded.intervals,
          status = excluded.status,
          revision = case when (availability_weeks.intervals, availability_weeks.status) is distinct from (excluded.intervals, excluded.status)
            then excluded.revision else availability_weeks.revision end,
          updated_at = case when (availability_weeks.intervals, availability_weeks.status) is distinct from (excluded.intervals, excluded.status)
            then now() else availability_weeks.updated_at end,
          submitted_at = case when (availability_weeks.intervals, availability_weeks.status) is distinct from (excluded.intervals, excluded.status)
            then excluded.submitted_at else availability_weeks.submitted_at end,
          submitted_by = case when (availability_weeks.intervals, availability_weeks.status) is distinct from (excluded.intervals, excluded.status)
            then excluded.submitted_by else availability_weeks.submitted_by end
          where availability_weeks.revision = excluded.revision - 1
        returning professional_id, week_start, intervals, status
      ), logged as (
        insert into availability_week_changes (professional_id, week_start, action, actor_id, before, after)
        select saved.professional_id, saved.week_start, ${intent}::text, ${actorId}::text,
          case when previous.week_start is not null
            then jsonb_build_object('status', previous.status, 'intervals', previous.intervals) end,
          jsonb_build_object('status', saved.status, 'intervals', saved.intervals)
        from saved left join previous using (week_start)
        where previous.week_start is null or previous.intervals <> saved.intervals or previous.status <> saved.status
      )
      select professional, fresh, allowed,
        1 / (not (professional and fresh and allowed) or (select count(*) from saved) = (select count(*) from requested))::int
          as complete
      from checked
    `;
  } catch (error) {
    // division_by_zero: the abort above.
    if ((error as { code?: unknown } | null)?.code === "22012") throw new AvailabilityError(STALE_SCHEDULE);
    throw error;
  }

  if (!result?.professional) throw new AvailabilityError(REJECTED);
  if (!result.fresh) throw new AvailabilityError(STALE_SCHEDULE);
  if (!result.allowed) throw new AvailabilityError(REJECTED);
}

// The set in force is the latest revision.
export async function getTemplateSet(professionalId: string): Promise<TemplateSet | null> {
  const sql = getDb();
  const [row] = await sql`
    select revision, templates, principal_id from availability_template_sets
    where professional_id = ${professionalId} order by revision desc limit 1
  `;
  if (!row) return null;

  return { revision: row.revision, templates: z.array(templateSchema).parse(row.templates), principalId: row.principal_id };
}

const withoutSunday = (intervals: unknown): Schedule =>
  scheduleSchema.parse(intervals).filter(({ weekday }) => weekday <= 6);

// RN-02: a hint from the habit, read only. Weeks left without hours once Sunday is dropped are no pattern.
export async function getTemplateSuggestion(professionalId: string): Promise<Schedule | null> {
  const sql = getDb();
  const [rows, recurring] = await Promise.all([
    sql`
      select week_start::text as week_start, intervals from availability_weeks
      where professional_id = ${professionalId} and status = 'submitted'
      order by week_start desc limit 4
    ` as unknown as Promise<Pick<WeekRow, "week_start" | "intervals">[]>,
    getSchedule(professionalId),
  ]);
  const submitted = rows
    .map((row) => ({
      weekStart: row.week_start,
      status: "submitted" as const,
      intervals: withoutSunday(row.intervals),
    }))
    .filter((week) => week.intervals.length > 0);

  // Every submitted week counts, the future ones included, so the reference week is the last possible one.
  return getUsualSchedule("9999-12-31", submitted, withoutSunday(recurring))?.intervals ?? null;
}

// A single statement: the new revision with all the templates, only if the loaded one is still the last.
// A simultaneous save passes that check and is then rejected by the primary key.
export async function saveTemplates(
  { professionalId, revision, templates, principalId }: SaveTemplatesInput,
  actorId: string,
): Promise<void> {
  const sql = getDb();
  let result;
  try {
    [result] = await sql`
      with professional as (
        select id from app_users where id = ${professionalId} and ${sql.unsafe(IS_PROFESSIONAL)}
      ), previous as (
        select coalesce(max(revision), 0) as revision from availability_template_sets
        where professional_id = ${professionalId}
      ), saved as (
        insert into availability_template_sets (professional_id, revision, templates, principal_id, actor_id)
        select professional.id, previous.revision + 1, ${JSON.stringify(templates)}::jsonb,
          ${principalId}::uuid, ${actorId}::text
        from professional, previous
        where previous.revision = ${revision}::int
      )
      select exists (select 1 from professional) as professional,
        previous.revision = ${revision}::int as fresh
      from previous
    `;
  } catch (error) {
    // unique_violation: the other save took this revision.
    if ((error as { code?: unknown } | null)?.code === "23505") throw new AvailabilityError(STALE_SCHEDULE);
    throw error;
  }

  if (!result?.professional) throw new AvailabilityError(REJECTED);
  if (!result.fresh) throw new AvailabilityError(STALE_SCHEDULE);
}
