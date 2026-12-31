import type { z } from "zod";
import type {
  ADMISSION_OUTCOMES,
  ADMISSION_ROUTES,
  admissionContextSchema,
  admissionSchema,
  PARTICIPANTS,
} from "../schemas/admissions.schema";

export type AdmissionRoute = (typeof ADMISSION_ROUTES)[number];
export type Participants = (typeof PARTICIPANTS)[number];
export type AdmissionOutcome = (typeof ADMISSION_OUTCOMES)[number];

export type AdmissionContextInput = z.infer<typeof admissionContextSchema>;
export type AdmissionInput = z.infer<typeof admissionSchema>;
export type AdmissionTherapy = NonNullable<AdmissionInput["therapy"]>;

export type Failure = {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string>; // keys are dotted input paths, e.g. "therapy.activeTreatment"
};

// What the rules need to know about a catalog service.
export type AdmissionService = {
  id: number;
  admissionRoute: AdmissionRoute;
  participants: Participants;
  active: boolean;
};

// Facts read on the server (RN-05, RN-12). Null service: not found.
export type AdmissionContext = {
  today: string; // YYYY-MM-DD in Lima
  previouslyRegistered: boolean;
  service: AdmissionService | null; // the requested one
  consultationService: AdmissionService | null; // the one chosen for the prior consultation
};

// Values derived by the server, ready to be stored.
export type AdmissionRecord = {
  serviceId: number; // the consultation service when the outcome is "prior_consultation"
  previouslyRegistered: boolean;
  therapyCheck: boolean;
  activeTreatment: boolean | null;
  lastAttentionOn: string | null; // YYYY-MM-DD; null if unknown or not asked
  hasSupport: boolean | null;
  supportReference: string | null;
  indicationValid: boolean | null;
  reason: string | null;
  outcome: AdmissionOutcome;
};

export type AdmissionEvaluation = { ok: true; admission: AdmissionRecord } | Failure;
