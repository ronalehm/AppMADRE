import { z } from "zod";

// A service row joined with its category name. Postgres numeric arrives as a string.
export const catalogRowSchema = z
  .object({
    code: z.string().regex(/^[a-z]+$/),
    category: z.string().min(1),
    name: z.string().min(1),
    billing: z.enum(["per_session", "fixed_total"]),
    price: z.coerce.number().positive(),
    included_sessions: z.number().int().positive().nullable(),
    scope: z.string().nullable(),
  })
  .transform(({ price, included_sessions, ...row }) => ({
    ...row,
    priceCents: Math.round(price * 100),
    includedSessions: included_sessions,
  }));
