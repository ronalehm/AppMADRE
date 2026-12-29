import { z } from "zod";

// A service row joined with its category name. Postgres numeric arrives as a string.
const rowShape = {
  code: z.string().regex(/^[a-z]+$/),
  category: z.string().min(1),
  name: z.string().min(1),
  billing: z.enum(["per_session", "fixed_total"]),
  price: z.coerce.number().positive(),
  included_sessions: z.number().int().positive().nullable(),
  scope: z.string().nullable(),
};

const toService = <T extends { price: number; included_sessions: number | null }>({
  price,
  included_sessions,
  ...row
}: T) => ({
  ...row,
  priceCents: Math.round(price * 100),
  includedSessions: included_sessions,
});

export const catalogRowSchema = z.object(rowShape).transform(toService);

// What administration needs on top: the ids to write with and whether it is offered.
export const managedRowSchema = z
  .object({ ...rowShape, id: z.number().int(), category_id: z.number().int(), active: z.boolean() })
  .transform(({ category_id, ...row }) => ({ ...toService(row), categoryId: category_id }));

export const categoryRowSchema = z.object({ id: z.number().int(), name: z.string().min(1) });

const MAX_LENGTH = 120;
const requiredText = z.string().normalize("NFC").trim().min(1).max(MAX_LENGTH);
// Largest amount a numeric(10,2) column holds, in cents.
const MAX_PRICE_CENTS = 9_999_999_999;

export const categoryInputSchema = z.strictObject({ name: requiredText });

export const serviceInputSchema = z.strictObject({
  name: requiredText,
  categoryId: z.number().int().positive(),
  code: z.string().regex(/^[a-z]+$/).max(MAX_LENGTH),
  billing: z.enum(["per_session", "fixed_total"]),
  priceCents: z.number().int().positive().max(MAX_PRICE_CENTS),
  scope: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .transform((value) => value || null),
});

// The billing type is chosen when the service is created and never changes.
export const serviceUpdateSchema = serviceInputSchema.omit({ billing: true });

const toCode = (value: string): string =>
  value
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

// 1 = "a", 26 = "z", 27 = "aa".
function toLetters(position: number): string {
  let letters = "";
  for (let rest = position; rest > 0; rest = Math.floor((rest - 1) / 26)) {
    letters = String.fromCharCode(97 + ((rest - 1) % 26)) + letters;
  }
  return letters;
}

// A proposal for the form; the unique index is what actually prevents duplicates.
export function suggestServiceCode(name: string, categoryName: string, taken: readonly string[]): string {
  const used = new Set(taken);
  const base = (toCode(name) || "servicio").slice(0, MAX_LENGTH);
  if (!used.has(base)) return base;

  // Leaves room for the letters added below.
  const withCategory = (base.slice(0, 80) + toCode(categoryName)).slice(0, MAX_LENGTH - 4);
  let candidate = withCategory;
  for (let position = 2; used.has(candidate); position++) {
    candidate = withCategory + toLetters(position);
  }
  return candidate;
}
