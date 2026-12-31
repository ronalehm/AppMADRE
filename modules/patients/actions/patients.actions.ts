"use server";

import type { z } from "zod";
import { type Actor, getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import {
  completeBirthDateSchema,
  findPatientSchema,
  listPatientsSchema,
  patientScheduleSchema,
  registerPatientSchema,
} from "../schemas/patients.schema";
import { getPatientSchedule } from "../services/packages.service";
import { completeBirthDate, findPatient, listPatients, registerPatient } from "../services/patients.service";
import type { Failure, Patient, PatientListRow, PatientsPage, SchedulePackage } from "../types/patients.types";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const BIRTH_DATE_TAKEN = "El paciente ya tiene fecha de nacimiento. Vuelve a cargar el listado.";
const SQLSTATE = /^[0-9A-Z]{5}$/i;

// Zod messages are fixed texts, so they never carry what was typed. First message per field.
function fieldErrorsOf({ issues }: z.ZodError): Failure["fieldErrors"] {
  const entries = issues.filter((issue) => issue.path.length > 0).map((issue) => [issue.path[0], issue.message]);
  return entries.length > 0 ? Object.fromEntries(entries.reverse()) : undefined;
}

// RN-10: every call needs an active actor with patients:manage, then a strict schema, then the service.
// RN-11: the log carries only the operation and a SQLSTATE, never the error message or personal data.
async function handle<T, R extends object>(
  operation: string,
  schema: z.ZodType<T>,
  input: unknown,
  run: (actor: Actor, data: T) => Promise<R>,
): Promise<({ ok: true } & R) | Failure> {
  try {
    const actor = await getActor();
    if (!actor || !can(actor.role, "patients:manage")) return { ok: false, error: GENERIC_ERROR };

    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, error: GENERIC_ERROR, fieldErrors: fieldErrorsOf(parsed.error) };

    return { ok: true, ...(await run(actor, parsed.data)) };
  } catch (error) {
    const code = (error as { code?: unknown } | null | undefined)?.code;
    console.error(`${operation} failed`, { code: typeof code === "string" && SQLSTATE.test(code) ? code : undefined });
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function findPatientAction(input: unknown): Promise<{ ok: true; patient: Patient | null } | Failure> {
  return handle("findPatientAction", findPatientSchema, input, async (_actor, data) => ({
    patient: await findPatient(data),
  }));
}

export async function registerPatientAction(
  input: unknown,
): Promise<{ ok: true; patient: Patient; existed: boolean } | Failure> {
  return handle("registerPatientAction", registerPatientSchema, input, (actor, data) =>
    registerPatient(data, actor.id),
  );
}

export async function listPatientsAction(input: unknown): Promise<({ ok: true } & PatientsPage<PatientListRow>) | Failure> {
  return handle("listPatientsAction", listPatientsSchema, input, (_actor, data) => listPatients(data));
}

// RN-39: an actor who also works as a psychologist never receives the notes.
export async function getPatientScheduleAction(
  input: unknown,
): Promise<{ ok: true; packages: SchedulePackage[]; notesHidden: boolean } | Failure> {
  return handle("getPatientScheduleAction", patientScheduleSchema, input, async (actor, { patientId }) => ({
    packages: await getPatientSchedule({ patientId, includeNotes: !actor.isPsychologist }),
    notesHidden: actor.isPsychologist,
  }));
}

export async function completeBirthDateAction(input: unknown): Promise<{ ok: true; patient: Patient } | Failure> {
  const result = await handle("completeBirthDateAction", completeBirthDateSchema, input, async (actor, data) => ({
    patient: await completeBirthDate(data, actor.id),
  }));
  if (!result.ok) return result;

  return result.patient ? { ok: true, patient: result.patient } : { ok: false, error: BIRTH_DATE_TAKEN };
}
