import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { NewAttention } from "@/modules/admissions";
import { listAdmissionCatalog } from "@/modules/catalog/server";
import { ReceptionNoAccess } from "@/modules/reception";

export default async function DashboardPage() {
  const { email, role, isPsychologist } = await requirePermission("dashboard:view");
  // Decided on the server: without the permission nothing is read and no data reaches the browser.
  if (!can(role, "patients:manage", isPsychologist)) return <ReceptionNoAccess />;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <h1 className="text-page-title">Inicio</h1>
      <NewAttention services={await listAdmissionCatalog()} actorEmail={email} />
    </div>
  );
}
