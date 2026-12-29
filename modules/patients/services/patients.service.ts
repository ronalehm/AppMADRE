import "server-only";
import { getDb } from "@/lib/db";
import { classifyAge, patientAge } from "../utils/patientRules";
import type { DocumentType, FindPatientInput, Patient, RegisterPatientInput } from "../types/patients.types";

// Callers check `patients:manage` and validate the input first; database errors propagate to them.

type PatientRow = {
  id: string;
  doc_type: DocumentType;
  doc_number: string;
  first_names: string;
  last_names: string;
  birth_date: string; // read as text, so no time zone shifts it
};

function toPatient(row: PatientRow): Patient {
  const age = patientAge(row.birth_date);
  return {
    id: row.id,
    docType: row.doc_type,
    docNumber: row.doc_number,
    firstNames: row.first_names,
    lastNames: row.last_names,
    birthDate: row.birth_date,
    age,
    classification: classifyAge(age),
  };
}

export async function findPatient({ docType, docNumber }: FindPatientInput): Promise<Patient | null> {
  const sql = getDb();
  const [row] = (await sql`
    select p.id, p.doc_type, p.doc_number, p.first_names, p.last_names, pa.birth_date::text as birth_date
    from persons p
    join patients pa on pa.person_id = p.id
    where p.doc_type = ${docType} and p.doc_number = ${docNumber}
  `) as PatientRow[];

  return row ? toPatient(row) : null;
}

// RN-08: a taken document creates and changes nothing; the existing patient is returned.
export async function registerPatient(
  input: RegisterPatientInput,
  createdBy: string,
): Promise<{ patient: Patient; existed: boolean }> {
  const { docType, docNumber, firstNames, lastNames, birthDate } = input;
  const sql = getDb();
  // One statement, so person and patient are inserted together or not at all.
  const [row] = (await sql`
    with new_person as (
      insert into persons (doc_type, doc_number, first_names, last_names)
      values (${docType}, ${docNumber}, ${firstNames}, ${lastNames})
      on conflict (doc_type, doc_number) do nothing
      returning id, doc_type, doc_number, first_names, last_names
    ), new_patient as (
      insert into patients (person_id, birth_date, created_by)
      select id, ${birthDate}::date, ${createdBy}::uuid from new_person
      returning person_id, birth_date
    )
    select p.id, p.doc_type, p.doc_number, p.first_names, p.last_names, pa.birth_date::text as birth_date
    from new_person p
    join new_patient pa on pa.person_id = p.id
  `) as PatientRow[];

  if (row) return { patient: toPatient(row), existed: false };

  // A second statement: the first one may not see a row committed while it was running.
  const existing = await findPatient({ docType, docNumber });
  if (!existing) throw new Error("Patient not found after conflict");

  return { patient: existing, existed: true };
}
