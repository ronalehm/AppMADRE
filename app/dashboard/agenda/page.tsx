import { requirePermission } from "@/lib/auth";
import { AgendaView } from "@/modules/reception";

export default async function AgendaPage() {
  await requirePermission("dashboard:view");
  return <AgendaView />;
}
