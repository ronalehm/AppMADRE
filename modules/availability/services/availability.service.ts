import "server-only";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { scheduleSchema } from "../schemas/availability.schema";
import type { Professional, SaveScheduleInput, Schedule } from "../types/availability.types";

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

// A single statement: the week and its history are saved together or not at all (RN-09). Nothing is
// written unless the stored week is still `expected` (RN-05) and differs from the new one. The
// `on conflict` condition re-checks the latest row, so `expected` is the value really replaced.
export async function saveSchedule(
  { professionalId, intervals, expected }: SaveScheduleInput,
  actorId: string,
): Promise<void> {
  const sql = getDb();
  const next = JSON.stringify(intervals);
  const loaded = JSON.stringify(expected);
  const [result] = await sql`
    with professional as (
      select id from app_users where id = ${professionalId} and ${sql.unsafe(IS_PROFESSIONAL)}
    ), previous as (
      select intervals from availability_schedules where professional_id = ${professionalId}
    ), saved as (
      insert into availability_schedules (professional_id, intervals)
      select professional.id, ${next}::jsonb from professional
      where coalesce((select intervals from previous), '[]'::jsonb) = ${loaded}::jsonb
        and ${next}::jsonb <> ${loaded}::jsonb
      on conflict (professional_id) do update set intervals = excluded.intervals, updated_at = now()
        where availability_schedules.intervals = ${loaded}::jsonb
      returning professional_id
    ), logged as (
      insert into availability_changes (professional_id, entity, actor_id, before, after)
      select saved.professional_id, 'schedule', ${actorId}, ${loaded}::jsonb, ${next}::jsonb from saved
    )
    select exists (select 1 from professional) as professional,
           exists (select 1 from saved) as saved,
           coalesce((select intervals from previous), '[]'::jsonb) = ${loaded}::jsonb
             and ${next}::jsonb = ${loaded}::jsonb as unchanged
  `;

  if (!result?.professional) throw new AvailabilityError(REJECTED);
  if (!result.saved && !result.unchanged) throw new AvailabilityError(STALE_SCHEDULE);
}
