"use server";

import type { z } from "zod";
import { type Actor, getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { findPatientSchema, listPatientsSchema, registerPatientSchema } from "../schemas/patients.schema";
import { findPatient, listPatients, registerPatient } from "../services/patients.service";
import type { Failure, Patient, PatientsPage } from "../types/patients.types";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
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

export async function listPatientsAction(input: unknown): Promise<({ ok: true } & PatientsPage) | Failure> {
  return handle("listPatientsAction", listPatientsSchema, input, (_actor, data) => listPatients(data));
}
