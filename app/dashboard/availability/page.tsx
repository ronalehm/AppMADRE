import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { AvailabilityView } from "@/modules/availability";
import { getPlanningWeeks, getProfessional, listProfessionals } from "@/modules/availability/server";

type AvailabilityPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function AvailabilityPage({ searchParams }: AvailabilityPageProps) {
  const { id, role, isPsychologist } = await requirePermission("dashboard:view");

  // RN-05: whoever manages anyone's week picks it in the URL and can load late.
  const any = can(role, "availability:submit-any", isPsychologist);
  if (!any && !can(role, "availability:submit-own", isPsychologist)) {
    redirect("/");
  }

  const { professional: selected, week } = await searchParams;
  // RN-04: everyone else only reaches their own record, whatever the URL says.
  const professionalId = any ? selected : id;
  const [professionals, professional] = await Promise.all([
    any ? listProfessionals() : undefined,
    typeof professionalId === "string" ? getProfessional(professionalId) : null,
  ]);
  const weeks = professional ? await getPlanningWeeks(professional.id, new Date(), any) : [];

  return (
    <AvailabilityView
      {...(professionals && { professionals })}
      professional={professional}
      weeks={weeks}
      // The view ignores a week that is not one of the shown.
      initialWeek={typeof week === "string" ? week : undefined}
      isOwn={professional?.id === id}
    />
  );
}
