import type { z } from "zod";
import type { catalogRowSchema } from "../schemas/catalog.schema";

export type CatalogService = z.output<typeof catalogRowSchema>;
