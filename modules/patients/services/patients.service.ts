import "server-only";
import type { z } from "zod";
import { getDb } from "@/lib/db";
import type { completeBirthDateSchema } from "../schemas/patients.schema";
import { classifyAge, patientAge } from "../utils/patientRules";
import { listPatientPackages } from "./packages.service";
import type {
  DocumentType,
  FindPatientInput,
  ListPatientsInput,
  Patient,
  PatientListRow,
  PatientsPage,
  RegisterPatientInput,
} from "../types/patients.types";

// Callers check `patients:manage` and validate the input first; database errors propagate to them.

type PatientRow = {
  id: string;
  doc_type: DocumentType;
  doc_number: string;
  first_names: string;
  last_names: string;
  birth_date: string | null; // read as text, so no time zone shifts it
};

const PAGE_SIZE = 8;

function toPatient(row: PatientRow): Patient {
  const age = row.birth_date === null ? null : patientAge(row.birth_date);
  return {
    id: row.id,
    docType: row.doc_type,
    docNumber: row.doc_number,
    firstNames: row.first_names,
    lastNames: row.last_names,
    birthDate: row.birth_date,
    age,
    classification: age === null ? null : classifyAge(age),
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

// Writes the date only while it is empty; null means the patient already has one and nothing changed.
export async function completeBirthDate(
  { patientId, birthDate }: z.output<typeof completeBirthDateSchema>,
  actorId: string,
): Promise<Patient | null> {
  const sql = getDb();
  // The date and its history row go in one statement, so neither exists without the other (RN-30).
  // ReadCommitted lets that statement see what the previous holder of the lock committed.
  const [, written, current] = (await sql.transaction(
    [
      sql`select pg_advisory_xact_lock(hashtextextended(${patientId}::uuid::text, 0))`,
      sql`
        with previous as (
          select * from patients
          where person_id = ${patientId}::uuid and birth_date is null
          for update
        ), updated as (
          update patients pa set birth_date = ${birthDate}::date
          from previous b
          where pa.person_id = b.person_id
          returning pa.*
        )
        insert into patient_changes (patient_id, actor_id, before, after)
        select u.person_id, ${actorId},
          jsonb_build_object('entity', 'patient', 'row', to_jsonb(b)),
          jsonb_build_object('entity', 'patient', 'row', to_jsonb(u))
        from updated u
        join previous b on b.person_id = u.person_id
        returning patient_id
      `,
      sql`
        select p.id, p.doc_type, p.doc_number, p.first_names, p.last_names, pa.birth_date::text as birth_date
        from persons p
        join patients pa on pa.person_id = p.id
        where p.id = ${patientId}::uuid
      `,
    ],
    { isolationLevel: "ReadCommitted" },
  )) as [unknown, unknown[], PatientRow[]];

  if (current.length === 0) throw new Error("Patient not found");

  return written.length > 0 ? toPatient(current[0]) : null;
}

// RN-12: `input` comes from listPatientsSchema (NFC, single spaces, trimmed).
export async function listPatients({ q, page }: ListPatientsInput): Promise<PatientsPage<PatientListRow>> {
  const sql = getDb();
  const docNumber = q.replace(/\s+/g, "").toUpperCase();
  // A term with digits is only a document number; without digits it may also be a name.
  const byName = !/\d/.test(q);
  const words = q.split(" ").map((word) => word.replace(/[\\%_]/g, "\\$&"));

  // One statement: filtered total, page clamped to the last valid one, and that page.
  // The `translate` characters are those of persons.search_name (migration 0007).
  const result = (await sql`
    with filtered as (
      select p.id, p.doc_type, p.doc_number, p.first_names, p.last_names, pa.birth_date::text as birth_date
      from persons p
      join patients pa on pa.person_id = p.id
      where ${q} = '' or p.doc_number = ${docNumber} or (${byName}::boolean and not exists (
        select 1 from unnest(${words}::text[]) as word
        where p.search_name not like '%' || translate(lower(word), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc') || '%' escape '\\'
      ))
    ),
    paging as (
      select count(*)::int as total,
        least(${page}::bigint, greatest(ceil(count(*) / 8.0)::int, 1))::int as page
      from filtered
    )
    select pg.total, pg.page, f.*
    from paging pg
    left join lateral (
      select * from filtered
      order by last_names, first_names, id
      limit 8 offset (pg.page - 1) * 8
    ) f on true
    order by f.last_names, f.first_names, f.id
  `) as (Omit<PatientRow, "id"> & { id: string | null; total: number; page: number })[];

  const total = result[0]?.total ?? 0;
  // Without matches the only row carries the totals and a null id.
  const patients = result.filter((row): row is typeof row & PatientRow => row.id !== null).map(toPatient);
  // One more query for the whole page; it has an entry for every id.
  const packages = await listPatientPackages(patients.map(({ id }) => id));

  return {
    rows: patients.map((patient) => ({ ...patient, ...packages.get(patient.id)! })),
    total,
    page: result[0]?.page ?? 1,
    pageCount: Math.max(Math.ceil(total / PAGE_SIZE), 1),
  };
}
