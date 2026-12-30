import { z } from "zod";

// Same values as the checks of db/migrations/0012_admissions.sql.
export const ADMISSION_ROUTES = ["consultation", "therapeutic", "direct", "online"] as const;
export const PARTICIPANTS = ["single", "couple", "family"] as const;
export const ADMISSION_OUTCOMES = ["enabled", "prior_consultation", "no_contract"] as const;

const MAX_TEXT_LENGTH = 500;
const MIN_ATTENTION_DATE = "1900-01-01";

const textField = (required: string) =>
  z.string(required).trim().min(1, required).max(MAX_TEXT_LENGTH, `Máximo ${MAX_TEXT_LENGTH} caracteres.`);

const yesNo = z.boolean("Elige sí o no.");
const reasonField = textField("Escribe el motivo.");
const serviceIdField = z.int32("Elige un servicio.").positive("Elige un servicio.");
// Exactly one patient until phase 4.
const patientIdsField = z.array(z.uuid("Identifica al paciente.")).length(1, "Identifica a un paciente.");

// Whether the date is in the future depends on "today": evaluateAdmission checks it.
const lastAttentionSchema = z.discriminatedUnion("known", [
  z.strictObject({
    known: z.literal(true),
    date: z.iso
      .date({ error: "Escribe una fecha válida.", abort: true })
      .refine((value) => value >= MIN_ATTENTION_DATE, "La fecha no puede ser anterior a 1900."),
  }),
  z.strictObject({ known: z.literal(false) }),
]);

// RN-08: the reference and the validity of the indication exist only, and always, with support.
const therapySchema = z
  .strictObject({
    activeTreatment: yesNo.nullable(),
    lastAttention: lastAttentionSchema.nullable(),
    hasSupport: yesNo,
    supportReference: textField("Anota en qué se basa el sustento.").nullable(),
    indicationValid: yesNo.nullable(),
  })
  .superRefine(({ hasSupport, supportReference, indicationValid }, ctx) => {
    const fields = [
      ["supportReference", supportReference, "Anota en qué se basa el sustento."],
      ["indicationValid", indicationValid, "Indica si la indicación es válida."],
    ] as const;
    for (const [field, value, required] of fields) {
      if (hasSupport === (value !== null)) continue;
      const message = hasSupport ? required : "Sin sustento no corresponde.";
      ctx.addIssue({ code: "custom", path: [field], message });
    }
  });

const consultationSchema = z.discriminatedUnion("accepted", [
  z.strictObject({ accepted: z.literal(true), serviceId: serviceIdField, reason: reasonField }),
  z.strictObject({ accepted: z.literal(false) }),
]);

export const admissionContextSchema = z.strictObject({ patientIds: patientIdsField });

// RN-12: strict input; the outcome, the route and "previously registered" are decided on the server.
// Which fields apply to each branch is checked by evaluateAdmission.
export const admissionSchema = z.strictObject({
  requestId: z.uuid(),
  patientIds: patientIdsField,
  serviceId: serviceIdField,
  isTherapy: yesNo.nullable(),
  reason: reasonField.nullable(),
  therapy: therapySchema.nullable(),
  consultation: consultationSchema.nullable(),
});
