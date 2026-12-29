import type { Client, Patient, PatientMatch } from "../types/reception.types";

const toSearchKey = (value: string): string =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function searchPatients(query: string, patients: Patient[], clients: Client[]): PatientMatch[] {
  const key = toSearchKey(query);
  if (!key) return [];

  return patients.flatMap((patient) => {
    if (!toSearchKey(patient.fullName).includes(key) && !patient.docNumber.includes(key)) return [];
    const client = clients.find(({ id }) => id === patient.clientId);
    return client ? [{ patient, client }] : [];
  });
}
