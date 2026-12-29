import type { Client, Patient, PatientMatch } from "../types/reception.types";

export function findPeople(patientId: string, patients: Patient[], clients: Client[]): PatientMatch | null {
  const patient = patients.find(({ id }) => id === patientId);
  const client = clients.find(({ id }) => id === patient?.clientId);
  return patient && client ? { patient, client } : null;
}
