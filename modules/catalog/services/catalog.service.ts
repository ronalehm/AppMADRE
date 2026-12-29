import "server-only";
import { getDb } from "@/lib/db";
import { catalogRowSchema } from "../schemas/catalog.schema";
import type { CatalogService } from "../types/catalog.types";

// One invalid row fails the whole read: prices are never shown partially.
export async function listCatalogServices(): Promise<CatalogService[]> {
  const sql = getDb();
  const rows = await sql`
    select service.code, category.name as category, service.name, service.billing,
           service.price, service.included_sessions, service.scope
    from catalog_services as service
    join catalog_categories as category on category.id = service.category_id
    order by category.sort_order, service.sort_order
  `;

  return catalogRowSchema.array().parse(rows);
}
