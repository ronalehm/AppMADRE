import { z } from "zod";

// The visible code, "002-ConAdu". It is composed here and never stored.
const formatCode = (number: number, abbreviation: string) => `${String(number).padStart(3, "0")}-${abbreviation}`;

const numberColumn = z.number().int().positive();
const CATEGORY_ABBREVIATION = /^[A-Z][a-z]{2}$/;
const SERVICE_ABBREVIATION = /^[A-Z][a-z]{2}[A-Z][a-z]{2}$/;

// A service row joined with its category. Postgres numeric arrives as a string.
const rowShape = {
  id: z.number().int(),
  number: numberColumn,
  abbreviation: z.string().regex(SERVICE_ABBREVIATION),
  category_number: numberColumn,
  category_abbreviation: z.string().regex(CATEGORY_ABBREVIATION),
  category: z.string().min(1),
  name: z.string().min(1),
  billing: z.enum(["per_session", "fixed_total"]),
  price: z.coerce.number().positive(),
  included_sessions: z.number().int().positive().nullable(),
  scope: z.string().nullable(),
};

type RowCodes = { number: number; abbreviation: string; category_number: number; category_abbreviation: string };

const toService = <T extends RowCodes & { price: number; included_sessions: number | null }>({
  number,
  category_number,
  category_abbreviation,
  price,
  included_sessions,
  ...row
}: T) => ({
  ...row,
  code: formatCode(number, row.abbreviation),
  categoryCode: formatCode(category_number, category_abbreviation),
  priceCents: Math.round(price * 100),
  includedSessions: included_sessions,
});

export const catalogRowSchema = z.object(rowShape).transform(toService);

// What administration needs on top: the ids to write with and whether it is offered.
export const managedRowSchema = z
  .object({ ...rowShape, category_id: z.number().int(), active: z.boolean() })
  .transform(({ category_id, ...row }) => ({ ...toService(row), categoryId: category_id }));

export const categoryRowSchema = z
  .object({
    id: z.number().int(),
    number: numberColumn,
    abbreviation: z.string().regex(CATEGORY_ABBREVIATION),
    name: z.string().min(1),
  })
  .transform(({ number, ...row }) => ({ ...row, code: formatCode(number, row.abbreviation) }));

const MAX_LENGTH = 120;
const requiredText = z.string().normalize("NFC").trim().min(1).max(MAX_LENGTH);
// Largest amount a numeric(10,2) column holds, in cents.
const MAX_PRICE_CENTS = 9_999_999_999;

// Accepts any capitalisation and stores each group of three letters capitalised: "conabc" is "ConAbc".
const abbreviationInput = (length: 3 | 6) =>
  z
    .string()
    .trim()
    .regex(new RegExp(`^[a-zA-Z]{${length}}$`), `Usa ${length} letras, sin tildes ni ñ.`)
    .transform((value) => value.toLowerCase().replace(/(^|(?<=^.{3}))./g, (letter) => letter.toUpperCase()));

export const categoryInputSchema = z.strictObject({ name: requiredText, abbreviation: abbreviationInput(3) });

export const serviceInputSchema = z.strictObject({
  name: requiredText,
  categoryId: z.number().int().positive(),
  abbreviation: abbreviationInput(6),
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

// The letters proposed for a name: its first three, without accents. The form lets them be edited.
export function suggestAbbreviation(name: string): string {
  const letters = name.normalize("NFD").replace(/[^a-z]/gi, "").slice(0, 3).toLowerCase();
  return letters.charAt(0).toUpperCase() + letters.slice(1);
}
