"use server";

import { revalidatePath } from "next/cache";
import { getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { saveWeeksSchema } from "../schemas/availability.schema";
import { AvailabilityError, saveWeeks } from "../services/availability.service";
import type { ActionResult } from "../types/availability.types";
import { getShownWeeks, getWritableWeeks, weekRange } from "../utils/weeks";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

// Session, active row, own record and deadline on every call, with the server clock: submit-any reaches
// every professional and shown week, submit-own only the actor's own open weeks (RN-02 to RN-05).
export async function saveWeeksAction(input: unknown): Promise<ActionResult> {
  try {
    const actor = await getActor();
    const any = !!actor && can(actor.role, "availability:submit-any", actor.isPsychologist);
    if (!actor || !(any || can(actor.role, "availability:submit-own", actor.isPsychologist))) {
      return { ok: false, error: GENERIC_ERROR };
    }

    const parsed = saveWeeksSchema.safeParse(input);
    if (!parsed.success) {
      // Only the refinements carry messages meant for the person.
      const issue = parsed.error.issues[0];
      return { ok: false, error: issue?.code === "custom" ? issue.message : GENERIC_ERROR };
    }

    if (!any && parsed.data.professionalId !== actor.id) return { ok: false, error: GENERIC_ERROR };

    const now = new Date();
    const writable = getWritableWeeks(now, any);
    const blocked = parsed.data.weeks.find((week) => !writable.includes(week.weekStart));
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

    await saveWeeks(parsed.data, actor.id);
    revalidatePath("/dashboard/availability");
    return { ok: true };
  } catch (error) {
    if (error instanceof AvailabilityError) return { ok: false, error: error.message };
    // Only the code: a database message can carry the values written.
    console.error("saveWeeksAction failed", { code: (error as { code?: unknown } | null | undefined)?.code });
    return { ok: false, error: GENERIC_ERROR };
  }
}
