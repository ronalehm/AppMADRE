import type {
  AdmissionContext,
  AdmissionEvaluation,
  AdmissionInput,
  AdmissionRecord,
  AdmissionService,
  AdmissionTherapy,
  Failure,
} from "../types/admissions.types";

const UNAVAILABLE_SERVICE = "Ese servicio ya no está disponible. Actualiza la página.";
const LATER_SERVICE = "Disponible más adelante.";
const INVALID_ANSWERS = "Revisa las respuestas.";
const NOT_APPLICABLE = "Este dato no corresponde a la atención elegida.";

type FieldErrors = Record<string, string>;

// RN-05: both dates are YYYY-MM-DD in Lima.
export function isPreviouslyRegistered(createdOn: string, today: string): boolean {
  return createdOn < today;
}

// RN-09 (assumption S3): the same day of the previous year is included. Comparing text
// leaves 28 February of the previous year out when today is 29 February.
function isWithinLastYear(date: string, today: string): boolean {
  return date >= `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
}

// RN-01, RN-16.
function serviceError(service: AdmissionService | null): string | null {
  if (!service?.active) return UNAVAILABLE_SERVICE;
  return service.participants === "single" ? null : LATER_SERVICE;
}

function invalid(fieldErrors: FieldErrors): Failure {
  return { ok: false, error: INVALID_ANSWERS, fieldErrors };
}

// RN-06, RN-07: which questions apply depends on "previously registered".
function therapyErrors(therapy: AdmissionTherapy, { previouslyRegistered, today }: AdmissionContext): FieldErrors {
  const errors: FieldErrors = {};
  const { activeTreatment, lastAttention } = therapy;
  if (!previouslyRegistered) {
    if (activeTreatment !== null) errors["therapy.activeTreatment"] = NOT_APPLICABLE;
    if (lastAttention !== null) errors["therapy.lastAttention"] = NOT_APPLICABLE;
    return errors;
  }
  if (activeTreatment === null) errors["therapy.activeTreatment"] = "Indica si hay tratamiento vigente.";
  if (lastAttention === null) errors["therapy.lastAttention"] = "Indica la última atención o «No consta».";
  else if (lastAttention.known && lastAttention.date > today) {
    errors["therapy.lastAttention.date"] = "La fecha no puede ser futura.";
  }
  return errors;
}

// RN-09: a new patient has neither active treatment nor last attention.
export function isTherapyEnabled(
  therapy: AdmissionTherapy,
  { previouslyRegistered, today }: Pick<AdmissionContext, "previouslyRegistered" | "today">,
): boolean {
  if (!therapy.hasSupport || !therapy.indicationValid) return false;
  if (!previouslyRegistered || therapy.activeTreatment) return true;
  return therapy.lastAttention?.known === true && isWithinLastYear(therapy.lastAttention.date, today);
}

// RN-04: only the reason.
function evaluateWithoutTherapy(input: AdmissionInput, context: AdmissionContext): AdmissionEvaluation {
  const errors: FieldErrors = {};
  if (input.reason === null) errors.reason = "Escribe el motivo.";
  if (input.therapy !== null) errors.therapy = NOT_APPLICABLE;
  if (input.consultation !== null) errors.consultation = NOT_APPLICABLE;
  if (Object.keys(errors).length > 0) return invalid(errors);

  return {
    ok: true,
    admission: {
      serviceId: input.serviceId,
      previouslyRegistered: context.previouslyRegistered,
      therapyCheck: false,
      activeTreatment: null,
      lastAttentionOn: null,
      hasSupport: null,
      supportReference: null,
      indicationValid: null,
      reason: input.reason,
      outcome: "enabled",
    },
  };
}

// RN-10, RN-11.
function evaluateTherapy(input: AdmissionInput, context: AdmissionContext): AdmissionEvaluation {
  const { therapy, consultation } = input;
  if (therapy === null) return invalid({ therapy: "Completa los datos de la terapia." });

  const errors = therapyErrors(therapy, context);
  if (input.reason !== null) errors.reason = NOT_APPLICABLE;
  if (Object.keys(errors).length > 0) return invalid(errors);

  const admission: AdmissionRecord = {
    serviceId: input.serviceId,
    previouslyRegistered: context.previouslyRegistered,
    therapyCheck: true,
    activeTreatment: therapy.activeTreatment,
    lastAttentionOn: therapy.lastAttention?.known ? therapy.lastAttention.date : null,
    hasSupport: therapy.hasSupport,
    supportReference: therapy.supportReference,
    indicationValid: therapy.indicationValid,
    reason: null,
    outcome: "enabled",
  };

  if (isTherapyEnabled(therapy, context)) {
    return consultation === null ? { ok: true, admission } : invalid({ consultation: NOT_APPLICABLE });
  }
  if (consultation === null) return invalid({ consultation: "Indica si acepta la consulta psicológica previa." });
  if (!consultation.accepted) return { ok: true, admission: { ...admission, outcome: "no_contract" } };

  const chosen = context.consultationService;
  const error = serviceError(chosen);
  if (error) return invalid({ "consultation.serviceId": error });
  if (chosen?.admissionRoute !== "consultation") {
    return invalid({ "consultation.serviceId": "Elige un servicio de consulta psicológica." });
  }
  return {
    ok: true,
    admission: {
      ...admission,
      serviceId: consultation.serviceId,
      reason: consultation.reason,
      outcome: "prior_consultation",
    },
  };
}

// RN-12: route and outcome are computed here, never taken from the browser.
export function evaluateAdmission(input: AdmissionInput, context: AdmissionContext): AdmissionEvaluation {
  const { service } = context;
  const error = serviceError(service);
  if (!service || error) return { ok: false, error: error ?? UNAVAILABLE_SERVICE };

  // RN-03: only online asks whether the attention is therapy.
  const online = service.admissionRoute === "online";
  if (online && input.isTherapy === null) return invalid({ isTherapy: "Indica si la atención es de terapia." });
  if (!online && input.isTherapy !== null) return invalid({ isTherapy: NOT_APPLICABLE });

  const therapyCheck = service.admissionRoute === "therapeutic" || input.isTherapy === true;
  return therapyCheck ? evaluateTherapy(input, context) : evaluateWithoutTherapy(input, context);
}
