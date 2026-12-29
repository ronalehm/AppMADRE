import { requirePermission } from "@/lib/auth";
import { PatientIdentification } from "@/modules/patients";

export default async function NewAttentionPage() {
  await requirePermission("patients:manage");

  return <PatientIdentification />;
}
