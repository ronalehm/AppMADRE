import "server-only";
import { getDb } from "@/lib/db";
import { listAdmissionCatalog } from "@/modules/catalog/server";
import { todayInLima } from "@/modules/patients/server";
import type { AdmissionContextInput, AdmissionInput, AdmissionOutcome, Failure } from "../types/admissions.types";
import { evaluateAdmission, isPreviouslyRegistered } from "../utils/admissionRules";

// Callers check `patients:manage` and validate the input first; database errors propagate to them.
// Nothing here is logged: it is personal and health data.

type SavedRow = { id: string; outcome: AdmissionOutcome; created_at: Date | string };

const UNKNOWN_PATIENT: Failure = { ok: false, error: "No se encontró al paciente. Identifícalo de nuevo." };

const toSaved = ({ id, outcome, created_at }: SavedRow) => ({
  ok: true as const,
  admissionId: id,
  outcome,
  createdAt: new Date(created_at).toISOString(),
});

// RN-05: decided with the patient record, never with data from the browser. Null: no such patient.
async function readPreviouslyRegistered(patientId: string, today: string): Promise<boolean | null> {
  const sql = getDb();
  const [row] = (await sql`
    select (created_at at time zone 'America/Lima')::date::text as created_on
    from patients
    where person_id = ${patientId}
  `) as { created_on: string }[];

  return row ? isPreviouslyRegistered(row.created_on, today) : null;
}

export async function getAdmissionContext({
  patientIds: [patientId],
}: AdmissionContextInput): Promise<{ ok: true; previouslyRegistered: boolean } | Failure> {
  const previouslyRegistered = await readPreviouslyRegistered(patientId, todayInLima());

  return previouslyRegistered === null ? UNKNOWN_PATIENT : { ok: true, previouslyRegistered };
}

// The patient is part of the match, so a reused request_id never answers with someone else's admission.
async function findByRequest(requestId: string, patientId: string): Promise<SavedRow | undefined> {
  const sql = getDb();
  const [row] = (await sql`
    select admission.id, admission.outcome, admission.created_at
    from admissions as admission
    join admission_patients as member on member.admission_id = admission.id
    where admission.request_id = ${requestId} and member.patient_id = ${patientId}
  `) as SavedRow[];

  return row;
}

export async function registerAdmission(
  input: AdmissionInput,
  actorId: string,
): Promise<ReturnType<typeof toSaved> | Failure> {
  const {
    requestId,
    patientIds: [patientId],
    serviceId,
    consultation,
  } = input;

  // A retry returns what was saved, even if the catalog changed since then.
  const retried = await findByRequest(requestId, patientId);
  if (retried) return toSaved(retried);

  const today = todayInLima();
  const previouslyRegistered = await readPreviouslyRegistered(patientId, today);
  if (previouslyRegistered === null) return UNKNOWN_PATIENT;

  // Read again when saving: only active services are listed.
  const catalog = await listAdmissionCatalog();
  const find = (id: number) => catalog.find((service) => service.id === id);
  const requested = find(serviceId);
  const chosen = consultation?.accepted ? find(consultation.serviceId) : undefined;

  const evaluation = evaluateAdmission(input, {
    today,
    previouslyRegistered,
    service: requested ? { ...requested, active: true } : null,
    consultationService: chosen ? { ...chosen, active: true } : null,
  });
  if (!evaluation.ok) return evaluation;

  const { admission } = evaluation;
  // The evaluation succeeded, so both services exist.
  const label = (id: number) => `${find(id)!.code} ${find(id)!.name}`;

  const sql = getDb();
  // One statement: admission, patient and history are saved together or not at all.
  const [row] = (await sql`
    with admission as (
      insert into admissions (
        request_id, requested_service_id, service_id, requested_service_label, service_label,
        previously_registered, therapy_check, active_treatment, last_attention_on, has_support,
        support_reference, indication_valid, reason, outcome, created_by
      )
      values (
        ${requestId}, ${serviceId}, ${admission.serviceId}, ${label(serviceId)}, ${label(admission.serviceId)},
        ${admission.previouslyRegistered}, ${admission.therapyCheck}, ${admission.activeTreatment},
        ${admission.lastAttentionOn}::date, ${admission.hasSupport}, ${admission.supportReference},
        ${admission.indicationValid}, ${admission.reason}, ${admission.outcome}, ${actorId}
      )
      on conflict (request_id) do nothing
      returning *
    ), member as (
      insert into admission_patients (admission_id, patient_id)
      select admission.id, ${patientId}::uuid from admission
      returning admission_id, patient_id
    ), logged as (
      insert into admission_changes (admission_id, action, actor_id, after)
      select admission.id, 'create', ${actorId},
             to_jsonb(admission) || jsonb_build_object('patient_ids', jsonb_build_array(member.patient_id))
      from admission
      join member on member.admission_id = admission.id
    )
    select id, outcome, created_at from admission
  `) as SavedRow[];

  if (row) return toSaved(row);

  // A second statement: the first one may not see a row committed while it was running.
  const existing = await findByRequest(requestId, patientId);
  if (!existing) return { ok: false, error: "No se pudo guardar la admisión. Vuelve a abrir la atención." };

  return toSaved(existing);
}
