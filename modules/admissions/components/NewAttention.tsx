"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { type Patient, PatientIdentification } from "@/modules/patients";
import { getAdmissionContextAction } from "../actions/admissions.actions";
import { AdmissionForm, type SavedAdmission } from "./AdmissionForm";
import type { AdmissionCatalogService } from "./ServiceSearch";

// Same text as the server, for a request that never gets an answer.
const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

const savedAtFormat = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  dateStyle: "medium",
  timeStyle: "short",
});

type Context =
  | { status: "loading" }
  | { status: "ready"; previouslyRegistered: boolean }
  | { status: "error"; error: string };

type AdmissionResultProps = {
  saved: SavedAdmission;
  patient: Patient;
  author: string;
  onRestart: () => void;
};

// What was saved is not edited here: the result replaces the form.
function AdmissionResult({ saved, patient, author, onRestart }: AdmissionResultProps) {
  const id = useId();
  const { title, service, consultationService, createdAt } = saved;
  const rows = [
    ["Paciente", `${patient.firstNames} ${patient.lastNames}`],
    ["Servicio", `${service.code} · ${service.name}`],
    ["Categoría", service.category],
    ...(consultationService ? [["Consulta previa", `${consultationService.code} · ${consultationService.name}`]] : []),
    ["Registrado por", author],
    ["Fecha y hora", savedAtFormat.format(new Date(createdAt))],
  ];

  return (
    <Card className="w-full max-w-180">
      <CardContent className="grid gap-4">
        <div id={id} role="status" className="grid gap-3">
          <h2 className="text-base font-medium">{title}</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {rows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-[13px] text-muted-foreground">{label}</dt>
                <dd className="font-medium wrap-break-word">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Button size="lg" autoFocus aria-describedby={id} className="justify-self-start" onClick={onRestart}>
          Nueva atención
        </Button>
      </CardContent>
    </Card>
  );
}

type NewAttentionProps = {
  services: AdmissionCatalogService[];
  actorEmail: string;
};

// UI-03: identification first, then the admission of that patient.
export function NewAttention({ services, actorEmail }: NewAttentionProps) {
  // A new round remounts the identification, which leaves the screen as it opens.
  const [round, setRound] = useState(0);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [context, setContext] = useState<Context>({ status: "loading" });
  const [saved, setSaved] = useState<(SavedAdmission & { patientId: string }) | null>(null);
  const latestRequest = useRef(0);

  async function loadContext(patientId: string) {
    const request = ++latestRequest.current;
    setContext({ status: "loading" });
    let next: Context;
    try {
      const response = await getAdmissionContextAction({ patientIds: [patientId] });
      next = response.ok
        ? { status: "ready", previouslyRegistered: response.previouslyRegistered }
        : { status: "error", error: response.error };
    } catch {
      next = { status: "error", error: GENERIC_ERROR };
    }
    // The answer for a patient that is no longer the last one is dropped.
    if (request === latestRequest.current) setContext(next);
  }

  function changePatient(next: Patient | null) {
    setPatient(next);
    setSaved(null);
    if (next) void loadContext(next.id);
  }

  function restart() {
    setRound(round + 1);
    changePatient(null);
  }

  // A save can finish after the patient changed: it belongs only to its own patient.
  const result = saved && saved.patientId === patient?.id ? saved : null;

  return (
    <div className="flex flex-col gap-6">
      <header className="grid gap-1">
        <h2 className="text-[22px] leading-7 font-bold tracking-[-0.005em]">Nueva atención</h2>
        <p className="text-sm text-muted-foreground">Identifica a la persona que será atendida y registra su admisión.</p>
      </header>

      <PatientIdentification key={round} showHeading={false} onPatientChange={changePatient} />

      {!patient ? null : result ? (
        <AdmissionResult saved={result} patient={patient} author={actorEmail} onRestart={restart} />
      ) : context.status === "loading" ? (
        <Skeleton className="h-40 w-full max-w-180" />
      ) : context.status === "error" ? (
        <div className="flex flex-col items-start gap-2">
          <p role="alert" className="text-sm text-destructive">
            {context.error}
          </p>
          <Button variant="outline" size="lg" onClick={() => void loadContext(patient.id)}>
            Reintentar
          </Button>
        </div>
      ) : (
        <AdmissionForm
          key={patient.id}
          patientId={patient.id}
          previouslyRegistered={context.previouslyRegistered}
          services={services}
          onSaved={(next) => setSaved({ ...next, patientId: patient.id })}
        />
      )}
    </div>
  );
}
