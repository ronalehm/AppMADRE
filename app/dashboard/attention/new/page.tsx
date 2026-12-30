import { requirePermission } from "@/lib/auth";
import { NewAttention } from "@/modules/admissions";
import { listAdmissionCatalog } from "@/modules/catalog/server";

export default async function NewAttentionPage() {
  const { email } = await requirePermission("patients:manage");

  return <NewAttention services={await listAdmissionCatalog()} actorEmail={email} />;
}
