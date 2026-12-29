import { requirePermission } from "@/lib/auth";
import { AgendaScreen } from "@/modules/reception";

export default async function AgendaPage() {
  await requirePermission("agenda:read-all");
  return <AgendaScreen />;
}
