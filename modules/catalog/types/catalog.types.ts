import type { z } from "zod";
import type {
  catalogRowSchema,
  categoryInputSchema,
  serviceInputSchema,
  serviceUpdateSchema,
} from "../schemas/catalog.schema";

export type CatalogService = z.output<typeof catalogRowSchema>;

export type ServiceInput = z.output<typeof serviceInputSchema>;
export type CategoryInput = z.output<typeof categoryInputSchema>;
export type ServiceUpdate = z.output<typeof serviceUpdateSchema>;
