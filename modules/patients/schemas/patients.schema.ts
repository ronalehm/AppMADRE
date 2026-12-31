import { z } from "zod";
import { todayInLima } from "../utils/patientRules";

export const DOC_TYPES = ["DNI", "CE"] as const;

// RN-04 (assumptions S1 and S2).
const DOC_NUMBER_RULES: Record<(typeof DOC_TYPES)[number], { pattern: RegExp; error: string }> = {
  DNI: { pattern: /^[0-9]{8}$/, error: "El DNI tiene 8 dígitos." },
  CE: { pattern: /^[A-Z0-9]{8,12}$/, error: "El CE tiene de 8 a 12 letras o números." },
};

const MIN_BIRTH_DATE = "1900-01-01";

const documentFields = {
  docType: z.enum(DOC_TYPES, "Elige un tipo de documento."),
  // RN-03: text without spaces, in upper case; leading zeros are kept.
  docNumber: z
    .string("Escribe el número de documento.")
    .transform((value) => value.replace(/\s+/g, "").toUpperCase()),
};

function checkDocNumber(
  { docType, docNumber }: { docType: (typeof DOC_TYPES)[number]; docNumber: string },
  ctx: z.RefinementCtx,
) {
  const rule = DOC_NUMBER_RULES[docType];
  if (!rule.pattern.test(docNumber)) ctx.addIssue({ code: "custom", path: ["docNumber"], message: rule.error });
}

// RN-05 (assumption S3).
const nameField = z
  .string("Este campo es obligatorio.")
  .refine((value) => !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(value), "Quita los caracteres no válidos.")
  .transform((value) => value.normalize("NFC").replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1, "Este campo es obligatorio.").max(100, "Máximo 100 caracteres."));

// abort: one error per field.
const birthDateField = z.iso
  .date({ error: "Escribe una fecha válida.", abort: true })
  .refine((value) => value >= MIN_BIRTH_DATE, "La fecha no puede ser anterior a 1900.")
  .refine((value) => value <= todayInLima(), "La fecha no puede ser futura.");

// RN-07: strict inputs; phone, email or any other extra key is rejected.
export const findPatientSchema = z.strictObject(documentFields).superRefine(checkDocNumber);

export const registerPatientSchema = z
  .strictObject({
    ...documentFields,
    firstNames: nameField,
    lastNames: nameField,
    birthDate: birthDateField,
  })
  .superRefine(checkDocNumber);

const patientIdField = z.uuid("El paciente no es válido.");

export const patientScheduleSchema = z.strictObject({ patientId: patientIdField });

export const completeBirthDateSchema = z.strictObject({ patientId: patientIdField, birthDate: birthDateField });

const intInRange = (max: number, error: string) => z.int(error).min(1, error).max(max, error);

// RN-32. `source` is never an input. A missing confirmation reaches the payment rule as false (RN-31).
const packageFields = {
  billing: z.enum(["package", "per_session"], "Elige una modalidad."),
  totalSessions: intInRange(999, "El total debe ser un número entero de 1 a 999.").nullable(),
  frequencyPerWeek: intInRange(99, "La frecuencia semanal debe ser un número entero de 1 a 99.").nullable(),
  paymentVerified: z.boolean("La confirmación de pago no es válida.").default(false),
};

function checkTotal(
  { billing, totalSessions }: { billing: "package" | "per_session"; totalSessions: number | null },
  ctx: z.RefinementCtx,
) {
  if ((billing === "package") === (totalSessions !== null)) return;
  const message = billing === "package" ? "Escribe el total de sesiones." : "Un paquete por sesión no lleva total.";
  ctx.addIssue({ code: "custom", path: ["totalSessions"], message });
}

export const createPackageSchema = z
  .strictObject({ patientId: patientIdField, ...packageFields })
  .superRefine(checkTotal);

// RN-36: `version` is the md5 of the row as it was loaded. The patient is read from the package.
export const updatePackageSchema = z
  .strictObject({
    packageId: z.uuid("El paquete no es válido."),
    version: z.string("La versión no es válida.").regex(/^[0-9a-f]{32}$/, "La versión no es válida."),
    ...packageFields,
  })
  .superRefine(checkTotal);

// RN-12: NFC first, then single spaces and trim; the limit counts the normalized term.
export const listPatientsSchema = z.strictObject({
  q: z
    .string("Escribe un término de búsqueda válido.")
    .transform((value) => value.normalize("NFC").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(100, "Máximo 100 caracteres.")),
  page: z.int("La página no es válida.").min(1, "La página no es válida."),
});
