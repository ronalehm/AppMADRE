"use client";

import { useEffect, useId, useState } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { getPatientScheduleAction } from "../actions/patients.actions";
import type { Patient, SchedulePackage, ScheduleSession, SessionStatus } from "../types/patients.types";
import { countUsedSessions, packagesInProgress } from "../utils/packageRules";
import { MISSING_VALUE } from "./PatientSummary";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

const STATUS_LABELS: Record<SessionStatus, string> = {
  pending: "Pendiente",
  attended: "Asistió",
  missed: "Faltó",
  rescheduled: "Reprogramada",
  made_up: "Recuperación",
  advanced: "Adelanto",
};

type Schedule = Awaited<ReturnType<typeof getPatientScheduleAction>>;

// The date is YYYY-MM-DD text; reordering it avoids any time zone shift.
const formatDate = (date: string) => date.split("-").reverse().join("/");

function packageTitle({ billing, totalSessions }: SchedulePackage): string {
  if (billing === "per_session") return "Por sesión";
  if (totalSessions === null) return MISSING_VALUE;
  return `${totalSessions} ${totalSessions === 1 ? "sesión" : "sesiones"}`;
}

function usageText({ billing, totalSessions, sessions }: SchedulePackage): string {
  const used = countUsedSessions(sessions);
  if (billing === "per_session" || totalSessions === null) return `${used} ${used === 1 ? "usada" : "usadas"}`;
  return `${used} / ${totalSessions} usadas`;
}

function sessionCells(session: ScheduleSession, notesHidden: boolean) {
  const cells = [
    { label: "Fecha", value: session.sessionDate && formatDate(session.sessionDate) },
    { label: "Hora", value: session.startTime || session.timeText },
    { label: "Terapia", value: session.therapy },
    { label: "Estado", value: <Badge variant="secondary">{STATUS_LABELS[session.status]}</Badge> },
    { label: "Terapeuta", value: session.therapist },
  ];
  return notesHidden ? cells : [...cells, { label: "Notas", value: session.notes }];
}

// Below `md` each row stacks as a labelled list. Changing `display` drops the native table semantics,
// so the roles are explicit.
function SessionsTable({
  sessions,
  notesHidden,
  labelledBy,
}: {
  sessions: ScheduleSession[];
  notesHidden: boolean;
  labelledBy: string;
}) {
  const headings = ["Fecha", "Hora", "Terapia", "Estado", "Terapeuta", ...(notesHidden ? [] : ["Notas"])];

  return (
    <Table role="table" aria-labelledby={labelledBy} className="max-md:block">
      <TableHeader role="rowgroup" className="max-md:sr-only">
        <TableRow role="row" className="hover:bg-transparent">
          {headings.map((heading) => (
            <TableHead
              key={heading}
              role="columnheader"
              className="h-9 px-3 text-xs font-normal text-muted-foreground"
            >
              {heading}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup" className="max-md:block">
        {sessions.map((session) => (
          <TableRow key={session.id} role="row" className="hover:bg-transparent max-md:block max-md:py-2">
            {sessionCells(session, notesHidden).map(({ label, value }) => (
              <TableCell
                key={label}
                role="cell"
                data-label={label}
                className={cn(
                  "px-3 py-2.5 align-top wrap-anywhere whitespace-pre-wrap",
                  "max-md:grid max-md:grid-cols-[6rem_minmax(0,1fr)] max-md:gap-2 max-md:py-1",
                  "max-md:before:text-[13px] max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]",
                  (label === "Fecha" || label === "Hora") && "md:min-w-24",
                  !value && "text-muted-foreground",
                )}
              >
                {value || MISSING_VALUE}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function PackageSection({
  item,
  number,
  inProgress,
  notesHidden,
}: {
  item: SchedulePackage;
  number: number;
  inProgress: boolean;
  notesHidden: boolean;
}) {
  const titleId = useId();

  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 id={titleId} className="text-[15px] font-semibold">
          {`Paquete ${number}: ${packageTitle(item)}`}
        </h3>
        {inProgress ? <Badge>En curso</Badge> : null}
        <span className="text-[13px] text-muted-foreground">{usageText(item)}</span>
        {item.frequencyPerWeek !== null ? (
          <span className="text-[13px] text-muted-foreground">{`${item.frequencyPerWeek} por semana`}</span>
        ) : null}
      </div>
      {item.sessions.length > 0 ? (
        <SessionsTable sessions={item.sessions} notesHidden={notesHidden} labelledBy={titleId} />
      ) : (
        <p className="text-muted-foreground">Sin citas registradas</p>
      )}
    </section>
  );
}

// Mounted on each open, so it always starts by loading the current schedule.
function ScheduleContent({ patientId }: { patientId: string }) {
  const [result, setResult] = useState<Schedule | null>(null);

  useEffect(() => {
    let active = true;
    getPatientScheduleAction({ patientId })
      .catch(() => ({ ok: false as const, error: GENERIC_ERROR }))
      .then((next) => {
        if (active) setResult(next);
      });
    return () => {
      active = false;
    };
  }, [patientId]);

  if (!result) {
    return (
      <div role="status" className="grid gap-3">
        <span className="sr-only">Cargando cronograma…</span>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  if (!result.ok) {
    return (
      <p role="alert" className="text-destructive">
        {result.error}
      </p>
    );
  }

  const { packages, notesHidden } = result;
  if (packages.length === 0) return <p className="py-8 text-center text-muted-foreground">Sin cronograma</p>;

  const inProgress = packagesInProgress(packages);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      {notesHidden ? <p className="text-[13px] text-muted-foreground">Notas ocultas</p> : null}
      {packages.map((item, index) => (
        <PackageSection
          key={item.id}
          item={item}
          number={index + 1}
          inProgress={inProgress.includes(item)}
          notesHidden={notesHidden}
        />
      ))}
    </div>
  );
}

// Read only (RN-13). Nothing about the patient goes to the URL.
export function PatientSchedule({
  open,
  onOpenChange,
  patient,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: Pick<Patient, "id" | "firstNames" | "lastNames"> | null;
  finalFocus: () => HTMLElement | null;
}) {
  const titleId = useId();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        finalFocus={finalFocus}
        className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-4xl"
      >
        <DialogHeader className="flex-row items-center justify-between border-b px-5 py-3">
          <DialogTitle id={titleId} className="min-w-0 text-[17px] leading-[22px] font-semibold wrap-anywhere">
            {patient ? `Cronograma de ${patient.firstNames} ${patient.lastNames}` : "Cronograma"}
          </DialogTitle>
          <DialogClose render={<Button variant="ghost" size="icon-sm" aria-label="Cerrar" />}>
            <X />
          </DialogClose>
        </DialogHeader>

        {/* Focusable so the keyboard can scroll it: there is no control inside. */}
        <div
          role="region"
          aria-labelledby={titleId}
          tabIndex={0}
          className="min-h-0 flex-1 overflow-y-auto rounded-b-xl px-5 py-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          {patient ? <ScheduleContent key={patient.id} patientId={patient.id} /> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
