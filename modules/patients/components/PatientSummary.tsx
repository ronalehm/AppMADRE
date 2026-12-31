import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Patient } from "../types/patients.types";

// Shown for an imported patient without a birth date: nothing is derived from it.
export const MISSING_VALUE = "Por completar";

const CLASSIFICATION_LABELS: Record<NonNullable<Patient["classification"]>, string> = {
  adult: "Adulto",
  minor: "Niño o adolescente",
};

// The date is YYYY-MM-DD text; reordering it avoids any time zone shift.
export const formatDate = (date: string) => date.split("-").reverse().join("/");

// Identification data only: a patient has no contact data (RN-07).
export function PatientSummary({ patient }: { patient: Patient }) {
  const rows = [
    ["Documento", `${patient.docType} ${patient.docNumber}`],
    ["Nombres", patient.firstNames],
    ["Apellidos", patient.lastNames],
    ["Fecha de nacimiento", patient.birthDate === null ? MISSING_VALUE : formatDate(patient.birthDate)],
    ["Edad", patient.age === null ? MISSING_VALUE : `${patient.age} ${patient.age === 1 ? "año" : "años"}`],
  ];

  return (
    <Card>
      <CardContent className="grid gap-3">
        {patient.classification ? (
          <Badge variant="secondary">{CLASSIFICATION_LABELS[patient.classification]}</Badge>
        ) : null}
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[13px] text-muted-foreground">{label}</dt>
              <dd className="font-medium wrap-break-word">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
