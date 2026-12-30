"use client";

import { Check } from "lucide-react";
import { useId, useState, useTransition } from "react";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { findPatientAction, registerPatientAction } from "../actions/patients.actions";
import { DOC_TYPES, findPatientSchema, registerPatientSchema } from "../schemas/patients.schema";
import type { DocumentType, Failure, FindPatientInput, Patient } from "../types/patients.types";
import { todayInLima } from "../utils/patientRules";
import { PatientSummary } from "./PatientSummary";

// Same text as the server, for a request that never gets an answer.
const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const EMPTY_PERSON = { firstNames: "", lastNames: "", birthDate: "" };
const ALREADY_REGISTERED = "Paciente ya registrado";
const NEW_PATIENT = "Paciente nuevo";
const NOT_FOUND = "No hay un paciente con este documento. Completa sus datos para registrarlo.";

type FieldErrors = NonNullable<Failure["fieldErrors"]>;
// What the last search or registration returned. `searched` is the document a registration uses (RN-02).
type Result = { patient: Patient; message: string } | { patient: null; searched: FindPatientInput };

// Zod messages are fixed texts; first message per field, as the server does.
function fieldErrorsOf({ issues }: z.ZodError): FieldErrors {
  return Object.fromEntries(issues.map((issue) => [issue.path[0], issue.message]).reverse());
}

function Field({
  label,
  error,
  ...props
}: React.ComponentProps<typeof Input> & { label: string; error: string | undefined }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id} className="text-[13px] text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        autoComplete="off"
        className="h-9"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-[13px] text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

// UI-02: search by document and, only when there is no record, register (RN-02).
// Inputs carry no `name` and nothing is put in the URL (RN-11).
type Props = {
  /** The identified patient, or null as soon as it stops being the one on screen. */
  onPatientChange?: (patient: Patient | null) => void;
  /** False when the host page already has its own heading. */
  showHeading?: boolean;
};

export function PatientIdentification({ onPatientChange, showHeading = true }: Props) {
  const [docType, setDocType] = useState<DocumentType>("DNI");
  const [docNumber, setDocNumber] = useState("");
  const [person, setPerson] = useState(EMPTY_PERSON);
  const [result, setResult] = useState<Result | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const docTypeId = useId();

  function show(next: Result | null) {
    setResult(next);
    onPatientChange?.(next?.patient ?? null);
  }

  function clearOutcome() {
    show(null);
    setErrors({});
    setFormError(null);
  }

  // Validates with the server's schema (the server stays the authority) and calls the action.
  function send<T, R extends { ok: true }>(
    schema: z.ZodType<T>,
    input: unknown,
    action: (data: T) => Promise<R | Failure>,
    onSuccess: (response: R, data: T) => void,
  ) {
    const parsed = schema.safeParse(input);
    setFormError(null);
    setErrors(parsed.success ? {} : fieldErrorsOf(parsed.error));
    if (!parsed.success) return;

    startTransition(async () => {
      try {
        const response = await action(parsed.data);
        if (response.ok) return onSuccess(response, parsed.data);
        setErrors(response.fieldErrors ?? {});
        setFormError(response.error);
      } catch {
        setFormError(GENERIC_ERROR);
      }
    });
  }

  function search() {
    show(null);
    send(findPatientSchema, { docType, docNumber }, findPatientAction, ({ patient }, searched) => {
      setPerson(EMPTY_PERSON);
      // A miss reports nothing: `search` already sent null.
      if (patient) show({ patient, message: ALREADY_REGISTERED });
      else setResult({ patient: null, searched });
    });
  }

  function register(searched: FindPatientInput) {
    send(registerPatientSchema, { ...searched, ...person }, registerPatientAction, ({ patient, existed }) => {
      show({ patient, message: existed ? ALREADY_REGISTERED : NEW_PATIENT });
    });
  }

  const personField = (field: keyof typeof EMPTY_PERSON) => ({
    value: person[field],
    error: errors[field],
    disabled: isPending,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setPerson({ ...person, [field]: event.target.value }),
  });

  const message = result ? (result.patient ? result.message : NOT_FOUND) : "";

  return (
    <div className="flex w-full max-w-180 flex-col gap-6">
      {showHeading ? (
        <header className="grid gap-1">
          <h1 className="text-[22px] leading-7 font-bold tracking-[-0.005em]">Nueva atención: paciente</h1>
          <p className="text-sm text-muted-foreground">Busca por documento a la persona que será atendida.</p>
        </header>
      ) : null}

      <form
        noValidate
        className="flex flex-wrap items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <div className="grid gap-1.5">
          <span id={docTypeId} className="text-[13px] leading-none font-medium text-muted-foreground">
            Tipo de documento
          </span>
          <ToggleGroup
            aria-labelledby={docTypeId}
            variant="outline"
            size="lg"
            disabled={isPending}
            value={[docType]}
            onValueChange={([value]) => {
              // Pressing the selected item again would leave no type.
              if (!value) return;
              setDocType(value as DocumentType);
              clearOutcome();
            }}
          >
            {DOC_TYPES.map((type) => (
              // The pressed background alone is barely visible: mark, border and weight say it too.
              <ToggleGroupItem
                key={type}
                value={type}
                className="min-w-18 aria-pressed:border-foreground aria-pressed:font-semibold"
              >
                {docType === type ? <Check aria-hidden="true" /> : null}
                {type}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="min-w-0 flex-1 basis-48">
          <Field
            label="Número de documento"
            autoFocus
            value={docNumber}
            error={errors.docNumber}
            disabled={isPending}
            onChange={(event) => {
              setDocNumber(event.target.value);
              clearOutcome();
            }}
          />
        </div>
        <Button type="submit" size="lg" className="mt-[19px]" disabled={isPending}>
          Buscar
        </Button>
      </form>

      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}

      {/* Always mounted, so that screen readers announce each new result. */}
      <p role="status" className="text-sm font-medium empty:hidden">
        {message}
      </p>

      {result?.patient ? <PatientSummary patient={result.patient} /> : null}

      {result && !result.patient ? (
        <Card>
          <CardHeader>
            <CardTitle>Registrar paciente</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              noValidate
              aria-label="Registrar paciente"
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                register(result.searched);
              }}
            >
              <p className="text-sm">
                <span className="text-muted-foreground">Documento: </span>
                <span className="font-medium">
                  {result.searched.docType} {result.searched.docNumber}
                </span>
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nombres" autoFocus {...personField("firstNames")} />
                <Field label="Apellidos" {...personField("lastNames")} />
                <Field
                  label="Fecha de nacimiento"
                  type="date"
                  min="1900-01-01"
                  max={todayInLima()}
                  {...personField("birthDate")}
                />
              </div>
              <Button type="submit" size="lg" className="justify-self-start" disabled={isPending}>
                Registrar paciente
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
