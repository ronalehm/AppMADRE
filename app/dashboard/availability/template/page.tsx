import { redirect } from "next/navigation";

import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/roles";
import { TemplateEditor } from "@/modules/availability";
import { getProfessional, getTemplateSet, getTemplateSuggestion } from "@/modules/availability/server";

type TemplatePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TemplatePage({ searchParams }: TemplatePageProps) {
  const { id, role, isPsychologist } = await requirePermission("dashboard:view");

  const any = can(role, "availability:submit-any", isPsychologist);
  if (!any && !can(role, "availability:submit-own", isPsychologist)) {
    redirect("/");
  }

  // The template reads do not authorize: everyone else only reaches their own record, whatever the URL says.
  const professionalId = any ? (await searchParams).professional : id;
  const professional = typeof professionalId === "string" ? await getProfessional(professionalId) : null;
  // Whoever can choose a professional does it on the availability screen.
  if (!professional) {
    redirect("/dashboard/availability");
  }

  const templateSet = await getTemplateSet(professional.id);
  // RN-02: only a first template starts from the habit.
  const suggestion = templateSet ? null : await getTemplateSuggestion(professional.id);

  return (
    <div className="flex flex-col gap-4">
      {professional.id !== id && (
        <p className="mx-auto w-full max-w-xl text-sm text-muted-foreground">Profesional: {professional.name}</p>
      )}
      <TemplateEditor professionalId={professional.id} templateSet={templateSet} suggestion={suggestion} />
    </div>
  );
}
