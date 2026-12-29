"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActor } from "@/lib/auth";
import { can } from "@/lib/roles";
import { categoryInputSchema, serviceInputSchema, serviceUpdateSchema } from "../schemas/catalog.schema";
import {
  CatalogError,
  createCategory,
  createService,
  listCatalogChanges,
  renameCategory,
  setServiceActive,
  updateService,
} from "../services/catalog.service";
import type { CatalogChange } from "../types/catalog.types";

export type CatalogActionResult = { ok: true } | { ok: false; error: string; field?: string };
export type CatalogHistoryResult = { ok: true; changes: CatalogChange[] } | { ok: false; error: string };

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

// Messages for the fields a person can get wrong in a form.
const FIELD_ERRORS: Record<string, string> = {
  name: "Escribe el nombre.",
  priceCents: "El precio debe ser mayor que cero.",
  categoryId: "Elige una categoría.",
  billing: "Elige cómo se cobra.",
  scope: "Revisa este texto.",
};

const id = z.number().int().positive();
const updateServiceSchema = z.strictObject({ id, data: serviceUpdateSchema });
const setActiveSchema = z.strictObject({ id, active: z.boolean() });
const renameCategorySchema = z.strictObject({ id, data: categoryInputSchema });
const historySchema = z.strictObject({ entity: z.enum(["service", "category"]), id });

function invalid(error: z.ZodError): CatalogActionResult {
  const issue = error.issues[0];
  const field = String(issue?.path.at(-1) ?? "");
  const tooBig = field === "priceCents" ? "El precio es demasiado alto." : "El texto es demasiado largo.";
  // The abbreviation says in the schema how many letters it takes: three or six.
  const message =
    field === "abbreviation"
      ? issue?.message
      : field in FIELD_ERRORS && (issue?.code === "too_big" ? tooBig : FIELD_ERRORS[field]);
  return message ? { ok: false, error: message, field } : { ok: false, error: GENERIC_ERROR };
}

// Session, active row and catalog:manage, asked on every call.
async function manager() {
  const actor = await getActor();
  return actor && can(actor.role, "catalog:manage") ? actor : null;
}

// Only the code: a database message can carry the values written.
function logFailure(action: string, error: unknown) {
  console.error(`${action} failed`, { code: (error as { code?: unknown } | null | undefined)?.code });
}

// Public entry points: session, active row and catalog:manage on every call, then a strict schema.
async function mutate<T>(
  action: string,
  schema: z.ZodType<T>,
  input: unknown,
  run: (data: T, actorId: string) => Promise<void>,
): Promise<CatalogActionResult> {
  try {
    const actor = await manager();
    if (!actor) return { ok: false, error: GENERIC_ERROR };

    const parsed = schema.safeParse(input);
    if (!parsed.success) return invalid(parsed.error);

    await run(parsed.data, actor.id);
    revalidatePath("/dashboard/services");
    return { ok: true };
  } catch (error) {
    if (error instanceof CatalogError) {
      return { ok: false, error: error.message, ...(error.field && { field: error.field }) };
    }
    logFailure(action, error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export async function createServiceAction(input: unknown): Promise<CatalogActionResult> {
  return mutate("createServiceAction", serviceInputSchema, input, createService);
}

export async function updateServiceAction(input: unknown): Promise<CatalogActionResult> {
  return mutate("updateServiceAction", updateServiceSchema, input, ({ id, data }, actorId) =>
    updateService(id, data, actorId),
  );
}

export async function setServiceActiveAction(input: unknown): Promise<CatalogActionResult> {
  return mutate("setServiceActiveAction", setActiveSchema, input, ({ id, active }, actorId) =>
    setServiceActive(id, active, actorId),
  );
}

export async function createCategoryAction(input: unknown): Promise<CatalogActionResult> {
  return mutate("createCategoryAction", categoryInputSchema, input, createCategory);
}

export async function renameCategoryAction(input: unknown): Promise<CatalogActionResult> {
  return mutate("renameCategoryAction", renameCategorySchema, input, ({ id, data }, actorId) =>
    renameCategory(id, data, actorId),
  );
}

// A read: it neither writes nor refreshes the screen.
export async function getCatalogHistoryAction(input: unknown): Promise<CatalogHistoryResult> {
  try {
    const parsed = (await manager()) ? historySchema.safeParse(input) : undefined;
    if (!parsed?.success) return { ok: false, error: GENERIC_ERROR };

    return { ok: true, changes: await listCatalogChanges(parsed.data.entity, parsed.data.id) };
  } catch (error) {
    logFailure("getCatalogHistoryAction", error);
    return { ok: false, error: GENERIC_ERROR };
  }
}
