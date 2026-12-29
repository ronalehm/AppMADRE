import type { z } from "zod";
import type {
  catalogRowSchema,
  categoryRowSchema,
  categoryInputSchema,
  changeRowSchema,
  managedRowSchema,
  serviceInputSchema,
  serviceUpdateSchema,
} from "../schemas/catalog.schema";

export type CatalogService = z.output<typeof catalogRowSchema>;

export type ServiceInput = z.output<typeof serviceInputSchema>;
export type CategoryInput = z.output<typeof categoryInputSchema>;
export type ServiceUpdate = z.output<typeof serviceUpdateSchema>;
export type ManagedService = z.output<typeof managedRowSchema>;
export type CatalogCategory = z.output<typeof categoryRowSchema>;
export type CatalogChange = z.output<typeof changeRowSchema>;
export type CatalogEntity = "service" | "category";
