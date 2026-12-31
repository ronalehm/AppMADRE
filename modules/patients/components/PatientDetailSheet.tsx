"use client";

import { useEffect, useId, useRef, useState, useTransition, type RefObject } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { completeBirthDateAction } from "../actions/patients.actions";
import { completeBirthDateSchema } from "../schemas/patients.schema";
import type { Patient } from "../types/patients.types";
import { todayInLima } from "../utils/patientRules";
import { PatientSummary } from "./PatientSummary";

// Same text as the server, for a request that never gets an answer.
const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

const SAVED_NOTICE = "Fecha de nacimiento guardada.";

// Saving disables or removes the focused control, which leaves the focus on it or on an ancestor.
// Anywhere else, the user has already moved on and the focus is not taken from there.
function focusIfLost(target: HTMLElement | null, scope: HTMLElement | null = target) {
  const active = document.activeElement;
  if (!active || active.contains(target) || scope?.contains(active)) target?.focus();
}

type BirthDateFormProps = { open: boolean; patientId: string; onSaved?: (patient: Patient) => void };

// Only for an imported patient without a birth date (RN-02). What was typed stays when saving fails.
function BirthDateForm({ open, patientId, onSaved }: BirthDateFormProps) {
  const [birthDate, setBirthDate] = useState("");
  // `invalid` is false when the date itself is fine, such as when somebody else completed it first.
  const [error, setError] = useState<{ message: string; invalid: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();
  const id = useId();
  const errorId = `${id}-error`;
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // After a failure, once the field is enabled again.
  useEffect(() => {
    if (open && error && !isPending) focusIfLost(inputRef.current, formRef.current);
  }, [open, error, isPending]);

  function save() {
    if (isPending) return;
    // Same rule as the server, which stays the authority.
    const parsed = completeBirthDateSchema.shape.birthDate.safeParse(birthDate);
    setError(parsed.success ? null : { message: parsed.error.issues[0].message, invalid: true });
    if (!parsed.success) return;

    startTransition(async () => {
      try {
        const result = await completeBirthDateAction({ patientId, birthDate: parsed.data });
        if (result.ok) return onSaved?.(result.patient);
        const fieldError = result.fieldErrors?.birthDate;
        setError({ message: fieldError ?? result.error, invalid: fieldError !== undefined });
      } catch {
        setError({ message: GENERIC_ERROR, invalid: false });
      }
    });
  }

  return (
    <form
      ref={formRef}
      noValidate
      aria-label="Completar fecha de nacimiento"
      className="mt-6 grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={id} className="text-[13px] text-muted-foreground">
          Fecha de nacimiento
        </Label>
        <Input
          ref={inputRef}
          id={id}
          type="date"
          min="1900-01-01"
          max={todayInLima()}
          autoComplete="off"
          className="h-9"
          value={birthDate}
          disabled={isPending}
          aria-invalid={error?.invalid ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => setBirthDate(event.target.value)}
        />
        {error ? (
          <p id={errorId} role="alert" className="text-[13px] text-destructive">
            {error.message}
          </p>
        ) : null}
      </div>
      <Button type="submit" className="justify-self-start" disabled={isPending}>
        Guardar fecha
      </Button>
    </form>
  );
}

type PatientRecordProps = {
  open: boolean;
  patient: Patient;
  titleRef: RefObject<HTMLElement | null>;
  onSaved?: (patient: Patient) => void;
};

// Mounted on each open and for each patient, so the notice never outlives the record it is about.
function PatientRecord({ open, patient, titleRef, onSaved }: PatientRecordProps) {
  const [wasMissing] = useState(patient.birthDate === null);
  const saved = wasMissing && patient.birthDate !== null;

  // The form is gone by now; the title is always there.
  useEffect(() => {
    if (open && saved) focusIfLost(titleRef.current);
  }, [open, saved, titleRef]);

  return (
    <>
      <PatientSummary patient={patient} />
      {/* Always mounted so screen readers announce the message; only its content changes. */}
      <p role="status" className="mt-6 text-[13px] text-success empty:sr-only">
        {saved ? SAVED_NOTICE : null}
      </p>
      {patient.birthDate === null ? <BirthDateForm open={open} patientId={patient.id} onSaved={onSaved} /> : null}
    </>
  );
}

// UI-10: read only, except for completing a missing birth date. It shows the row it is given, so nothing
// about the patient goes to the URL (RN-11). `onSaved` may arrive after the sheet closed or changed patient.
export function PatientDetailSheet({
  open,
  onOpenChange,
  patient,
  finalFocus,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: Patient | null;
  finalFocus: () => HTMLElement | null;
  onSaved?: (patient: Patient) => void;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        showCloseButton={false}
        finalFocus={finalFocus}
        className="gap-0 shadow-sheet data-[side=right]:w-full data-[side=right]:sm:max-w-105"
      >
        <SheetHeader className="flex-row items-center justify-between border-b px-5 py-3">
          <SheetTitle
            ref={titleRef}
            tabIndex={-1}
            className="rounded-sm text-[17px] leading-[22px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Ficha de paciente
          </SheetTitle>
          <SheetClose render={<Button variant="ghost" size="icon-sm" aria-label="Cerrar" />}>
            <X />
          </SheetClose>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-6">
          {patient ? (
            <PatientRecord key={patient.id} open={open} patient={patient} titleRef={titleRef} onSaved={onSaved} />
          ) : null}
        </div>

        <SheetFooter className="flex-row justify-end border-t px-5 py-3">
          <SheetClose render={<Button variant="secondary" />}>Cerrar</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
