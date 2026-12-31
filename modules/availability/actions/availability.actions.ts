"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { saveTemplatesSchema, saveWeeksSchema } from "../schemas/availability.schema";
import { AvailabilityError, saveTemplates, saveWeeks } from "../services/availability.service";
import type { ActionResult } from "../types/availability.types";
import { getShownWeeks, getWritableWeeks, weekRange } from "../utils/weeks";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

type Caller = { actorId: string; any: boolean };

// Session, active row, permission and own record on every call: submit-any reaches every professional,
// submit-own only the actor.
async function runAction<Data extends { professionalId: string }>(
  name: string,
  schema: z.ZodType<Data>,
  input: unknown,
  write: (data: Data, caller: Caller) => Promise<ActionResult>,
): Promise<ActionResult> {
  try {
    const actor = await getActor();
    const any = !!actor && can(actor.role, "availability:submit-any", actor.isPsychologist);
    if (!actor || !(any || can(actor.role, "availability:submit-own", actor.isPsychologist))) {
      return { ok: false, error: GENERIC_ERROR };
    }

    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      // Only the refinements carry messages meant for the person.
      const issue = parsed.error.issues[0];
      return { ok: false, error: issue?.code === "custom" ? issue.message : GENERIC_ERROR };
    }

    if (!any && parsed.data.professionalId !== actor.id) return { ok: false, error: GENERIC_ERROR };

    return await write(parsed.data, { actorId: actor.id, any });
  } catch (error) {
    if (error instanceof AvailabilityError) return { ok: false, error: error.message };
    // Only the code: a database message can carry the values written.
    console.error(`${name} failed`, { code: (error as { code?: unknown } | null | undefined)?.code });
    return { ok: false, error: GENERIC_ERROR };
  }
}

// The deadline is checked with the server clock: submit-any reaches every shown week, submit-own only
// the open ones (RN-02 to RN-05).
export async function saveWeeksAction(input: unknown): Promise<ActionResult> {
  return runAction("saveWeeksAction", saveWeeksSchema, input, async (data, { actorId, any }) => {
    const now = new Date();
    const writable = getWritableWeeks(now, any);
    const blocked = data.weeks.find((week) => !writable.includes(week.weekStart));
    if (blocked) {
      // A shown week is only blocked by its deadline; anything else is outside the window.
      const expired = getShownWeeks(now).includes(blocked.weekStart);
      return {
        ok: false,
        error: expired
          ? `El plazo de la semana del ${weekRange(blocked.weekStart)} venció. Pide a recepción que lo cargue.`
          : GENERIC_ERROR,
      };
    }

    await saveWeeks(data, actorId);
    revalidatePath("/dashboard/availability");
    return { ok: true };
  });
}

export async function saveTemplatesAction(input: unknown): Promise<ActionResult> {
  return runAction("saveTemplatesAction", saveTemplatesSchema, input, async (data, { actorId }) => {
    await saveTemplates(data, actorId);
    revalidatePath("/dashboard/availability/template");
    return { ok: true };
  });
}
