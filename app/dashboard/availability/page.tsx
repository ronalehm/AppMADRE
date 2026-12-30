import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { AvailabilityView } from "@/modules/availability";
import { getProfessional, getSchedule, listProfessionals } from "@/modules/availability/server";

type AvailabilityPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AvailabilityPage({ searchParams }: AvailabilityPageProps) {
  const { id, role, isPsychologist } = await requirePermission("dashboard:view");

  // RN-02: whoever manages anyone's week picks it in the URL.
  if (can(role, "availability:submit-any", isPsychologist)) {
    const { professional: selected } = await searchParams;
    const [professionals, professional] = await Promise.all([
      listProfessionals(),
      typeof selected === "string" ? getProfessional(selected) : null,
    ]);
    const schedule = professional ? await getSchedule(professional.id) : [];

    return <AvailabilityView professionals={professionals} professional={professional} schedule={schedule} />;
  }

  // Everyone else only reaches their own week: the URL is never read.
  if (!can(role, "availability:submit-own", isPsychologist)) {
    redirect("/");
  }

  const professional = await getProfessional(id);
  const schedule = professional ? await getSchedule(professional.id) : [];

  return <AvailabilityView professional={professional} schedule={schedule} />;
}
