import { requirePermission } from "@/lib/auth";
import { CatalogView } from "@/modules/catalog";
import { listCatalogServices } from "@/modules/catalog/server";

export default async function ServicesPage() {
  await requirePermission("catalog:read");
  const services = await listCatalogServices();
  return <CatalogView services={services} />;
}
