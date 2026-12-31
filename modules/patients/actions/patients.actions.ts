"use server";

import type { z } from "zod";
import { type Actor, getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import {
  completeBirthDateSchema,
  createPackageSchema,
  findPatientSchema,
  listPatientsSchema,
  patientScheduleSchema,
  registerPatientSchema,
  updatePackageSchema,
} from "../schemas/patients.schema";
import { createPackage, getPatientSchedule, updatePackage } from "../services/packages.service";
import { completeBirthDate, findPatient, listPatients, registerPatient } from "../services/patients.service";
import type {
  Failure,
  FailureReason,
  Patient,
  PatientListRow,
  PatientsPage,
  SchedulePackage,
} from "../types/patients.types";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const BIRTH_DATE_TAKEN = "El paciente ya tiene fecha de nacimiento. Vuelve a cargar el listado.";
const SQLSTATE = /^[0-9A-Z]{5}$/i;
const REASON_ERRORS: Record<FailureReason, string> = {
  stale: "El registro cambió mientras tanto. Vuelve a abrir el cronograma.",
  paymentRequired: "Confirma que el pago fue verificado en recepción.",
  totalBelowSessions: "El total no puede ser menor que las citas no reprogramadas del paquete.",
};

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

// Same access and input checks as `handle`; a rejection the user can solve also carries its reason.
async function savePackage<T>(
  operation: string,
  schema: z.ZodType<T>,
  input: unknown,
  save: (data: T, actorId: string) => Promise<FailureReason | null>,
): Promise<{ ok: true } | Failure> {
  const result = await handle(operation, schema, input, async (actor, data) => ({
    reason: await save(data, actor.id),
  }));
  if (!result.ok) return result;

  const { reason } = result;
  return reason ? { ok: false, error: REASON_ERRORS[reason], reason } : { ok: true };
}

export async function createPackageAction(input: unknown): Promise<{ ok: true } | Failure> {
  return savePackage("createPackageAction", createPackageSchema, input, createPackage);
}

export async function updatePackageAction(input: unknown): Promise<{ ok: true } | Failure> {
  return savePackage("updatePackageAction", updatePackageSchema, input, updatePackage);
}
