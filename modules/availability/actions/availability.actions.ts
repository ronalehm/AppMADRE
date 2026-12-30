"use server";

import { revalidatePath } from "next/cache";
import { getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { saveScheduleSchema } from "../schemas/availability.schema";
import { AvailabilityError, saveSchedule } from "../services/availability.service";
import type { ActionResult } from "../types/availability.types";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

// Session, active row and RN-02 on every call: submit-any reaches every professional,
// submit-own only the actor's own row.
export async function saveScheduleAction(input: unknown): Promise<ActionResult> {
  try {
    const actor = await getActor();
    const any = !!actor && can(actor.role, "availability:submit-any", actor.isPsychologist);
    if (!actor || !(any || can(actor.role, "availability:submit-own", actor.isPsychologist))) {
      return { ok: false, error: GENERIC_ERROR };
    }

    const parsed = saveScheduleSchema.safeParse(input);
    if (!parsed.success) {
      // Only the refinements carry messages meant for the person.
      const issue = parsed.error.issues[0];
      return { ok: false, error: issue?.code === "custom" ? issue.message : GENERIC_ERROR };
    }

    if (!any && parsed.data.professionalId !== actor.id) return { ok: false, error: GENERIC_ERROR };

    await saveSchedule(parsed.data, actor.id);
    revalidatePath("/dashboard/availability");
    return { ok: true };
  } catch (error) {
    if (error instanceof AvailabilityError) return { ok: false, error: error.message };
    // Only the code: a database message can carry the values written.
    console.error("saveScheduleAction failed", { code: (error as { code?: unknown } | null | undefined)?.code });
    return { ok: false, error: GENERIC_ERROR };
  }
}
