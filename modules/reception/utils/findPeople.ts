import { SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import type { PatientMatch } from "../types/reception.types";

export function findPeople(patientId: string): PatientMatch | null {
  const patient = SAMPLE_PATIENTS.find(({ id }) => id === patientId);
  const client = SAMPLE_CLIENTS.find(({ id }) => id === patient?.clientId);
  return patient && client ? { patient, client } : null;
}
