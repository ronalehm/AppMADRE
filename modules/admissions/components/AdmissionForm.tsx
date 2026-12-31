"use client";

import { Check } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { todayInLima } from "@/modules/patients";
import { registerAdmissionAction } from "../actions/admissions.actions";
import { admissionSchema } from "../schemas/admissions.schema";
import type { AdmissionContext, AdmissionInput, AdmissionOutcome } from "../types/admissions.types";
import { evaluateAdmission, isTherapyEnabled } from "../utils/admissionRules";
import { type AdmissionCatalogService, ServiceSearch } from "./ServiceSearch";

// Same text as the server, for a request that never gets an answer.
const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const SELECTED_STYLE = "min-w-16 aria-pressed:border-foreground aria-pressed:font-semibold";

// Nothing declarative is preselected: null and "" mean "not answered".
const NO_ANSWERS = {
  isTherapy: null as boolean | null,
  activeTreatment: null as boolean | null,
  lastDate: "",
  lastUnknown: false,
  hasSupport: null as boolean | null,
  supportReference: "",
  indicationValid: null as boolean | null,
  reason: "",
  accepted: null as boolean | null,
  consultation: null as AdmissionCatalogService | null,
  consultationReason: "",
};

type Errors = Record<string, string | undefined>;
type Question = { field: string; name: string; message: string };

export type SavedAdmission = {
  outcome: AdmissionOutcome;
  title: string;
  createdAt: string;
  service: AdmissionCatalogService;
  consultationService: AdmissionCatalogService | null;
};

type AdmissionFormProps = {
  patientId: string;
  previouslyRegistered: boolean;
  services: AdmissionCatalogService[];
  onSaved: (saved: SavedAdmission) => void;
};

function outcomeTitle(outcome: AdmissionOutcome, therapyCheck: boolean): string {
  if (outcome === "prior_consultation") return "Consulta previa registrada";
  if (outcome === "no_contract") return "Finalizado sin contratación";
  return therapyCheck ? "Terapia habilitada" : "Admisión registrada";
}

// The date error belongs to the "last attention" field.
const toFieldKey = (path: string) => path.replace(/\.date$/, "");

function ErrorText({ id, children }: { id: string; children: string | undefined }) {
  return children ? (
    <p id={id} className="text-[13px] text-destructive">
      {children}
    </p>
  ) : null;
}

function Choice({ value, label, selected }: { value: string; label: string; selected: boolean }) {
  return (
    <ToggleGroupItem value={value} className={SELECTED_STYLE}>
      {selected ? <Check aria-hidden="true" /> : null}
      {label}
    </ToggleGroupItem>
  );
}

function YesNo({
  field,
  label,
  value,
  error,
  onChange,
}: {
  field: string;
  label: string;
  value: boolean | null;
  error: string | undefined;
  onChange: (value: boolean) => void;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div data-field={field} className="grid gap-1.5">
      <span id={id} className="text-sm font-medium">
        {label}
      </span>
      <ToggleGroup
        aria-labelledby={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        variant="outline"
        size="lg"
        value={value === null ? [] : [value ? "yes" : "no"]}
        onValueChange={([next]) => {
          // Pressing the selected item again keeps the answer.
          if (next) onChange(next === "yes");
        }}
      >
        <Choice value="yes" label="Sí" selected={value === true} />
        <Choice value="no" label="No" selected={value === false} />
      </ToggleGroup>
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
}

function TextField({
  field,
  label,
  value,
  error,
  hint,
  multiline,
  onChange,
}: {
  field: string;
  label: string;
  value: string;
  error: string | undefined;
  hint?: string;
  multiline?: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const Control = multiline ? Textarea : Input;

  return (
    <div data-field={field} className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Control
        id={id}
        value={value}
        maxLength={500}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined}
        onChange={(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value)}
      />
      {hint ? (
        <p id={hintId} className="text-[13px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
}

function ServiceField({
  field,
  label,
  error,
  ...props
}: Omit<React.ComponentProps<typeof ServiceSearch>, "id" | "errorId"> & {
  field: string;
  label: string;
  error: string | undefined;
}) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div data-field={field} className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <ServiceSearch id={id} errorId={error ? errorId : undefined} {...props} />
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
}

// UI-03: asks only what the route of the service needs. The server stays the authority (RN-12).
// The parent remounts it for another patient, which clears the answers and renews the request id.
export function AdmissionForm({ patientId, previouslyRegistered, services, onSaved }: AdmissionFormProps) {
  const [service, setService] = useState<AdmissionCatalogService | null>(null);
  const [answers, setAnswers] = useState(NO_ANSWERS);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  // Kept when the same submission is retried.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [isPending, startTransition] = useTransition();
  const saving = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const lastId = useId();

  const today = todayInLima();
  const online = service?.admissionRoute === "online";
  const therapyCheck = service?.admissionRoute === "therapeutic" || (online && answers.isTherapy === true);
  const withoutTherapy = !!service && !therapyCheck && (!online || answers.isTherapy === false);
  const supportReference = answers.supportReference.trim();

  const therapy = !therapyCheck
    ? null
    : {
        activeTreatment: previouslyRegistered ? answers.activeTreatment : null,
        lastAttention: !previouslyRegistered
          ? null
          : answers.lastUnknown
            ? { known: false as const }
            : answers.lastDate
              ? { known: true as const, date: answers.lastDate }
              : null,
        // Null while unanswered: the schema rejects it and nothing is sent.
        hasSupport: answers.hasSupport as boolean,
        supportReference: answers.hasSupport ? supportReference || null : null,
        indicationValid: answers.hasSupport ? answers.indicationValid : null,
      };

  const therapyQuestions: Question[] = [];
  if (therapy) {
    if (previouslyRegistered && answers.activeTreatment === null) {
      therapyQuestions.push({ field: "therapy.activeTreatment", name: "Tratamiento vigente", message: "Indica si hay tratamiento vigente." });
    }
    if (previouslyRegistered && therapy.lastAttention === null) {
      therapyQuestions.push({ field: "therapy.lastAttention", name: "Última atención", message: "Indica la última atención o «No consta»." });
    }
    if (answers.hasSupport === null) {
      therapyQuestions.push({ field: "therapy.hasSupport", name: "Sustento", message: "Elige sí o no." });
    }
    if (answers.hasSupport && !supportReference) {
      therapyQuestions.push({ field: "therapy.supportReference", name: "Referencia del sustento", message: "Anota en qué se basa el sustento." });
    }
    if (answers.hasSupport && answers.indicationValid === null) {
      therapyQuestions.push({ field: "therapy.indicationValid", name: "Indicación válida", message: "Indica si la indicación es válida." });
    }
  }

  const dateInRange = !answers.lastDate || (answers.lastDate >= "1900-01-01" && answers.lastDate <= today);
  const notEnabled =
    therapy !== null &&
    therapyQuestions.length === 0 &&
    (!previouslyRegistered || dateInRange) &&
    !isTherapyEnabled(therapy, { previouslyRegistered, today });

  const questions: Question[] = [];
  if (online && answers.isTherapy === null) {
    questions.push({ field: "isTherapy", name: "Si es de terapia", message: "Indica si la atención es de terapia." });
  }
  questions.push(...therapyQuestions);
  if (withoutTherapy && !answers.reason.trim()) {
    questions.push({ field: "reason", name: "Motivo", message: "Escribe el motivo." });
  }
  if (notEnabled && answers.accepted === null) {
    questions.push({ field: "consultation", name: "Consulta previa", message: "Indica si acepta la consulta psicológica previa." });
  }
  if (notEnabled && answers.accepted && !answers.consultation) {
    questions.push({ field: "consultation.serviceId", name: "Servicio de consulta", message: "Elige un servicio." });
  }
  if (notEnabled && answers.accepted && !answers.consultationReason.trim()) {
    questions.push({ field: "consultation.reason", name: "Motivo de la consulta", message: "Escribe el motivo." });
  }

  const draft = {
    requestId,
    patientIds: [patientId],
    serviceId: service?.id,
    isTherapy: online ? answers.isTherapy : null,
    reason: withoutTherapy ? answers.reason.trim() || null : null,
    therapy,
    consultation: !notEnabled
      ? null
      : answers.accepted
        ? { accepted: true, serviceId: answers.consultation?.id, reason: answers.consultationReason.trim() }
        : answers.accepted === false
          ? { accepted: false }
          : null,
  };

  // Same schema and rules as the server, to show errors and the expected outcome before sending.
  const parsed = admissionSchema.safeParse(draft);
  const context: AdmissionContext = {
    today,
    previouslyRegistered,
    service: service && { ...service, active: true },
    consultationService: answers.consultation && { ...answers.consultation, active: true },
  };
  const evaluation = service ? evaluateAdmission(draft as AdmissionInput, context) : null;
  const preview = parsed.success && evaluation?.ok ? evaluation.admission : null;

  const unsupportedReason = !answers.hasSupport
    ? "sin sustento"
    : !answers.indicationValid
      ? "indicación no válida"
      : "sin tratamiento vigente ni atención en los últimos 12 meses";

  function localErrors(): Errors {
    if (!service) return { serviceId: "Elige un servicio." };
    const ruleErrors: Errors = (evaluation && !evaluation.ok && evaluation.fieldErrors) || {};
    const dateKey = "therapy.lastAttention.date";
    const found: Errors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) found[toFieldKey(issue.path.join("."))] ??= issue.message;
      // Incomplete answers: of the rules, only the future date is worth showing.
      if (ruleErrors[dateKey]) found[toFieldKey(dateKey)] = ruleErrors[dateKey];
    } else {
      for (const [path, message] of Object.entries(ruleErrors)) found[toFieldKey(path)] = message;
    }
    for (const { field, message } of questions) found[field] = message;
    return found;
  }

  function focusField(field: string) {
    formRef.current
      ?.querySelector<HTMLElement>(
        ["input:not([aria-hidden])", "textarea", "button"].map((tag) => `[data-field="${field}"] ${tag}`).join(","),
      )
      ?.focus();
  }

  function focusFirstError(found: Errors) {
    const fields = Array.from(formRef.current?.querySelectorAll<HTMLElement>("[data-field]") ?? []);
    const first = fields.find(({ dataset }) => found[dataset.field as string]);
    if (first) focusField(first.dataset.field as string);
  }

  function submit() {
    if (saving.current) return;
    setFormError(null);
    const found = localErrors();
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirstError(found);
    if (!service || !parsed.success || !evaluation) return;
    if (!evaluation.ok) return setFormError(evaluation.error);

    saving.current = true;
    startTransition(async () => {
      try {
        const response = await registerAdmissionAction(parsed.data);
        if (response.ok) {
          setRequestId(crypto.randomUUID());
          onSaved({
            outcome: response.outcome,
            title: outcomeTitle(response.outcome, therapyCheck),
            createdAt: response.createdAt,
            service,
            consultationService: response.outcome === "prior_consultation" ? answers.consultation : null,
          });
          return;
        }
        const serverErrors: Errors = {};
        for (const [path, message] of Object.entries(response.fieldErrors ?? {})) {
          serverErrors[toFieldKey(path)] = message;
        }
        setErrors(serverErrors);
        setFormError(response.error);
        focusFirstError(serverErrors);
      } catch {
        setFormError(GENERIC_ERROR);
      } finally {
        saving.current = false;
      }
    });
  }

  // Correcting a field removes its error.
  function answer(field: string, patch: Partial<typeof NO_ANSWERS>) {
    setAnswers((current) => ({ ...current, ...patch }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  // Another service is another admission: answers, errors and request id start again.
  function chooseService(next: AdmissionCatalogService | null) {
    if (next?.id === service?.id) return;
    setService(next);
    setAnswers(NO_ANSWERS);
    setErrors({});
    setFormError(null);
    setRequestId(crypto.randomUUID());
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    const target = event.target as HTMLElement;
    // In the service search, Enter only picks from the list.
    if (target.getAttribute("role") === "combobox") return event.preventDefault();
    if (!event.ctrlKey && !event.metaKey && !(target instanceof HTMLInputElement)) return;
    event.preventDefault();
    if (!event.repeat) submit();
  }

  const lastLabelId = `${lastId}-label`;
  const lastErrorId = `${lastId}-error`;
  const lastError = errors["therapy.lastAttention"];

  return (
    <Card className="w-full max-w-180">
      <CardHeader>
        <CardTitle>
          <h2>Servicio y admisión</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form
          ref={formRef}
          noValidate
          aria-label="Servicio y admisión"
          className="grid gap-4"
          onKeyDown={handleKeyDown}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <ServiceField
            field="serviceId"
            label="Servicio"
            services={services}
            value={service}
            error={errors.serviceId}
            autoFocus
            onValueChange={chooseService}
          />

          {online ? (
            <YesNo
              field="isTherapy"
              label="¿La atención elegida es de terapia?"
              value={answers.isTherapy}
              error={errors.isTherapy}
              onChange={(isTherapy) => answer("isTherapy", { isTherapy })}
            />
          ) : null}

          {therapyCheck ? (
            <>
              <p className="text-sm text-muted-foreground">
                {previouslyRegistered
                  ? "Se evalúa como paciente previo"
                  : "Se evalúa como paciente nuevo (ficha creada hoy)"}
              </p>

              {previouslyRegistered ? (
                <>
                  <YesNo
                    field="therapy.activeTreatment"
                    label="¿Tiene tratamiento vigente?"
                    value={answers.activeTreatment}
                    error={errors["therapy.activeTreatment"]}
                    onChange={(activeTreatment) => answer("therapy.activeTreatment", { activeTreatment })}
                  />
                  <div data-field="therapy.lastAttention" className="grid gap-1.5">
                    <Label id={lastLabelId} htmlFor={lastId}>
                      Última atención clínica
                    </Label>
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        id={lastId}
                        type="date"
                        className="h-9 w-44"
                        min="1900-01-01"
                        max={today}
                        value={answers.lastDate}
                        aria-invalid={lastError ? true : undefined}
                        aria-describedby={lastError ? lastErrorId : undefined}
                        onChange={(event) =>
                          answer("therapy.lastAttention", { lastDate: event.target.value, lastUnknown: false })
                        }
                      />
                      <ToggleGroup
                        aria-labelledby={lastLabelId}
                        variant="outline"
                        size="lg"
                        value={answers.lastUnknown ? ["unknown"] : []}
                        onValueChange={([next]) =>
                          answer("therapy.lastAttention", { lastUnknown: !!next, lastDate: "" })
                        }
                      >
                        <Choice value="unknown" label="No consta" selected={answers.lastUnknown} />
                      </ToggleGroup>
                    </div>
                    <ErrorText id={lastErrorId}>{lastError}</ErrorText>
                  </div>
                </>
              ) : null}

              <YesNo
                field="therapy.hasSupport"
                label={
                  previouslyRegistered
                    ? "¿Tiene sustento?"
                    : "¿Trae referencia, documento, informe o diagnóstico preliminar?"
                }
                value={answers.hasSupport}
                error={errors["therapy.hasSupport"]}
                onChange={(hasSupport) => answer("therapy.hasSupport", { hasSupport })}
              />

              {answers.hasSupport ? (
                <>
                  <TextField
                    field="therapy.supportReference"
                    label="¿En qué se basa el sustento?"
                    hint="Anota solo la referencia del sustento, no diagnósticos"
                    value={answers.supportReference}
                    error={errors["therapy.supportReference"]}
                    onChange={(value) => answer("therapy.supportReference", { supportReference: value })}
                  />
                  <YesNo
                    field="therapy.indicationValid"
                    label="¿La indicación es vigente, pertinente y válida?"
                    value={answers.indicationValid}
                    error={errors["therapy.indicationValid"]}
                    onChange={(indicationValid) => answer("therapy.indicationValid", { indicationValid })}
                  />
                </>
              ) : null}
            </>
          ) : null}

          {withoutTherapy ? (
            <TextField
              field="reason"
              label="Motivo"
              multiline
              value={answers.reason}
              error={errors.reason}
              onChange={(reason) => answer("reason", { reason })}
            />
          ) : null}

          {notEnabled ? (
            <>
              <p className="text-sm font-medium">La terapia no se habilita: {unsupportedReason}.</p>
              <YesNo
                field="consultation"
                label="¿Acepta una consulta psicológica previa?"
                value={answers.accepted}
                error={errors.consultation}
                onChange={(accepted) => answer("consultation", { accepted })}
              />
              {answers.accepted ? (
                <>
                  <ServiceField
                    field="consultation.serviceId"
                    label="Servicio de consulta"
                    services={services.filter((item) => item.admissionRoute === "consultation")}
                    value={answers.consultation}
                    error={errors["consultation.serviceId"]}
                    onValueChange={(consultation) => answer("consultation.serviceId", { consultation })}
                  />
                  <TextField
                    field="consultation.reason"
                    label="Motivo de la consulta"
                    multiline
                    value={answers.consultationReason}
                    error={errors["consultation.reason"]}
                    onChange={(value) => answer("consultation.reason", { consultationReason: value })}
                  />
                </>
              ) : null}
            </>
          ) : null}

          <div className="grid gap-2 border-t pt-4">
            {!service ? null : questions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className="text-muted-foreground">Falta:</span>
                {questions.map(({ field, name }) => (
                  <Button
                    key={field}
                    type="button"
                    variant="link"
                    className="h-9 px-0"
                    onClick={() => focusField(field)}
                  >
                    {name}
                  </Button>
                ))}
              </div>
            ) : preview ? (
              <p className="text-sm">
                <span className="block text-muted-foreground">Listo para guardar</span>
                <span className="font-medium">Al guardar: {outcomeTitle(preview.outcome, preview.therapyCheck)}</span>
              </p>
            ) : null}

            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button type="submit" size="lg" disabled={isPending}>
                {isPending ? "Guardando…" : "Guardar admisión"}
              </Button>
              <span className="text-[13px] text-muted-foreground">En un texto largo, Ctrl+Enter o Cmd+Enter guarda.</span>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
