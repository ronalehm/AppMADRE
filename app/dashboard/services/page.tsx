import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { CatalogView } from "@/modules/catalog";
import { listCatalogServices, listCategories, listManagedServices } from "@/modules/catalog/server";

export default async function ServicesPage() {
  const actor = await requirePermission("catalog:read");

  if (can(actor.role, "catalog:manage")) {
    const [services, categories] = await Promise.all([listManagedServices(), listCategories()]);
    return <CatalogView services={services} categories={categories} />;
  }

  return <CatalogView services={await listCatalogServices()} />;
}
