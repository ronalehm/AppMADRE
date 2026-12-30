import type { z } from "zod";
import type { DOC_TYPES, findPatientSchema, listPatientsSchema, registerPatientSchema } from "../schemas/patients.schema";

export type DocumentType = (typeof DOC_TYPES)[number];
export type FindPatientInput = z.output<typeof findPatientSchema>;
export type RegisterPatientInput = z.output<typeof registerPatientSchema>;
export type ListPatientsInput = z.output<typeof listPatientsSchema>;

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

export type Failure = {
  ok: false;
  error: string;
  fieldErrors?: Partial<Record<keyof RegisterPatientInput, string>>;
};

export type PatientsPage = { rows: Patient[]; total: number; page: number; pageCount: number };
