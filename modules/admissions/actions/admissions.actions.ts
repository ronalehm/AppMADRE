"use server";

import type { z } from "zod";
import { type Actor, getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { admissionContextSchema, admissionSchema } from "../schemas/admissions.schema";
import { getAdmissionContext, registerAdmission } from "../services/admissions.service";
import type { AdmissionOutcome, Failure } from "../types/admissions.types";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const SQLSTATE = /^[0-9A-Z]{5}$/i;

// First message per field, keyed by dotted path. Unknown keys are left out: their message repeats them.
function fieldErrorsOf({ issues }: z.ZodError): Failure["fieldErrors"] {
  const entries = issues
    .filter((issue) => issue.path.length > 0 && issue.code !== "unrecognized_keys")
    .map((issue) => [issue.path.join("."), issue.message]);
  return entries.length > 0 ? Object.fromEntries(entries.reverse()) : undefined;
}

// Every call needs an active actor with patients:manage, then a strict schema, then the service.
// RN-17: the log carries only the operation and a SQLSTATE, never the error message or admission data.
async function handle<T, R extends { ok: true }>(
  operation: string,
  schema: z.ZodType<T>,
  input: unknown,
  run: (actor: Actor, data: T) => Promise<R | Failure>,
): Promise<R | Failure> {
  try {
    const actor = await getActor();
    if (!actor || !can(actor.role, "patients:manage")) return { ok: false, error: GENERIC_ERROR };

    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, error: GENERIC_ERROR, fieldErrors: fieldErrorsOf(parsed.error) };

    return await run(actor, parsed.data);
  } catch (error) {
    const code = (error as { code?: unknown } | null | undefined)?.code;
    console.error(`${operation} failed`, { code: typeof code === "string" && SQLSTATE.test(code) ? code : undefined });
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function getAdmissionContextAction(
  input: unknown,
): Promise<{ ok: true; previouslyRegistered: boolean } | Failure> {
  return handle("getAdmissionContextAction", admissionContextSchema, input, (_actor, data) =>
    getAdmissionContext(data),
  );
}

export async function registerAdmissionAction(
  input: unknown,
): Promise<{ ok: true; admissionId: string; outcome: AdmissionOutcome; createdAt: string } | Failure> {
  return handle("registerAdmissionAction", admissionSchema, input, (actor, data) => registerAdmission(data, actor.id));
}
