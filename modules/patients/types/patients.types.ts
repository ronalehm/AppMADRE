import type { z } from "zod";
import type {
  DOC_TYPES,
  createPackageSchema,
  findPatientSchema,
  listPatientsSchema,
  registerPatientSchema,
  updatePackageSchema,
} from "../schemas/patients.schema";

export type DocumentType = (typeof DOC_TYPES)[number];
export type FindPatientInput = z.output<typeof findPatientSchema>;
export type RegisterPatientInput = z.output<typeof registerPatientSchema>;
export type ListPatientsInput = z.output<typeof listPatientsSchema>;
export type CreatePackageInput = z.output<typeof createPackageSchema>;
export type UpdatePackageInput = z.output<typeof updatePackageSchema>;

// RN-07: no contact data.
export type Patient = {
  id: string; // persons.id
  docType: DocumentType;
  docNumber: string;
  firstNames: string;
  lastNames: string;
  birthDate: string | null; // YYYY-MM-DD; only an imported patient may lack it
  age: number | null; // derived
  classification: "minor" | "adult" | null; // derived
};

// Rejections the user can solve; any other failure only has the message.
export type FailureReason = "stale" | "paymentRequired" | "totalBelowSessions";

export type Failure = {
  ok: false;
  error: string;
  reason?: FailureReason;
  fieldErrors?: Partial<Record<keyof RegisterPatientInput | keyof CreatePackageInput, string>>;
};

export type PatientsPage<Row extends Patient> = {
  rows: Row[];
  total: number;
  page: number;
  pageCount: number;
};

export type PackageBilling = "package" | "per_session";
export type SessionStatus = "pending" | "attended" | "missed" | "rescheduled" | "made_up" | "advanced";

export type PackageSummary = {
  id: string;
  billing: PackageBilling;
  totalSessions: number | null; // null when billed per session
  used: number;
  therapies: string[]; // distinct therapies of its sessions
};

export type PatientPackages = {
  packages: PackageSummary[]; // only those in progress
  hasPackages: boolean;
};

export type PatientListRow = Patient & PatientPackages;

export type ScheduleSession = {
  id: string;
  sessionDate: string | null; // YYYY-MM-DD
  startTime: string | null; // HH:mm, Lima time
  timeText: string | null; // the time as written in the workbook
  therapy: string | null;
  status: SessionStatus;
  therapist: string | null;
  professionalId: string | null;
  notes: string | null; // also null when hidden from the actor
};

export type SchedulePackage = {
  id: string;
  imported: boolean;
  billing: PackageBilling;
  totalSessions: number | null;
  frequencyPerWeek: number | null;
  version: string; // md5 of the package row, sent back when saving (RN-36)
  sessions: ScheduleSession[];
};
