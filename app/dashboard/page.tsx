import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { ReceptionHome, ReceptionNoAccess } from "@/modules/reception";

export default async function DashboardPage() {
  const actor = await requirePermission("dashboard:view");
  // Decided on the server: without the permission no reception data reaches the browser.
  return can(actor.role, "agenda:read-all", actor.isPsychologist) ? (
    <ReceptionHome canManagePatients={can(actor.role, "patients:manage", actor.isPsychologist)} />
  ) : (
    <ReceptionNoAccess />
  );
}
