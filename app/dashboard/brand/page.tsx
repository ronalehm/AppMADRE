import { requirePermission } from "@/lib/auth";
import { BrandReference } from "@/modules/brand";

export default async function BrandPage() {
  await requirePermission("dashboard:view");
  return <BrandReference />;
}
