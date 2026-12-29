import { requirePermission } from "@/lib/auth";
import { ReceptionHome } from "@/modules/reception";

export default async function DashboardPage() {
  await requirePermission("dashboard:view");
  return <ReceptionHome />;
}
