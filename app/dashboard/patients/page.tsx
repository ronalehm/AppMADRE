import { requirePermission } from "@/lib/auth";
import { PatientsView } from "@/modules/patients";
import { listPatients } from "@/modules/patients/server";

export default async function PatientsPage() {
  await requirePermission("patients:manage");

  const initialPage = await listPatients({ q: "", page: 1 });

  return <PatientsView initialPage={initialPage} />;
}
