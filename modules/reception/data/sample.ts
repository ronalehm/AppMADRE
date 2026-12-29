import "server-only";

import type { Appointment, Balance, Client, Patient } from "../types/reception.types";

// Datos inventados para pruebas (RN-07): el repositorio es público.

export const SAMPLE_CLIENTS: Client[] = [
  { id: "client-1", fullName: "Rosa Ejemplo", phone: "000 000 001" },
  { id: "client-2", fullName: "José Prueba", phone: "000 000 002" },
  { id: "client-3", fullName: "Lucía Ficticia", phone: "000 000 003" },
  { id: "client-4", fullName: "Ramón Demo", phone: "000 000 004" },
  { id: "client-5", fullName: "Sofía Muestra", phone: "000 000 005" },
];

// patient-2 y patient-5 son su propio cliente.
export const SAMPLE_PATIENTS: Patient[] = [
  { id: "patient-1", fullName: "Álvaro Ejemplo", docType: "DNI", docNumber: "00000001", clientId: "client-1" },
  { id: "patient-2", fullName: "José Prueba", docType: "DNI", docNumber: "00000002", clientId: "client-2" },
  { id: "patient-3", fullName: "Martín Ficticio", docType: "CE", docNumber: "000000003", clientId: "client-3" },
  { id: "patient-4", fullName: "Inés Demo", docType: "DNI", docNumber: "00000004", clientId: "client-4" },
  { id: "patient-5", fullName: "Sofía Muestra", docType: "CE", docNumber: "000000005", clientId: "client-5" },
  { id: "patient-6", fullName: "Tomás Ejemplo", docType: "DNI", docNumber: "00000006", clientId: "client-1" },
];

export const SAMPLE_APPOINTMENTS: Appointment[] = [
  { id: "appointment-1", day: "today", time: "15:00", patientId: "patient-1", service: "Terapia individual", psychologist: "Psic. Elena Ejemplo", confirmed: false },
  { id: "appointment-2", day: "today", time: "09:00", patientId: "patient-2", service: "Evaluación", psychologist: "Psic. Raúl Prueba", confirmed: false },
  { id: "appointment-3", day: "today", time: "11:30", patientId: "patient-3", service: "Terapia de lenguaje", psychologist: "Psic. Elena Ejemplo", confirmed: false },
  { id: "appointment-4", day: "today", time: "17:30", patientId: "patient-4", service: "Terapia familiar", psychologist: "Psic. Raúl Prueba", confirmed: false },
  { id: "appointment-5", day: "today", time: "10:00", patientId: "patient-5", service: "Terapia individual", psychologist: "Psic. Elena Ejemplo", confirmed: true },
  { id: "appointment-6", day: "tomorrow", time: "16:00", patientId: "patient-6", service: "Terapia individual", psychologist: "Psic. Raúl Prueba", confirmed: false },
  { id: "appointment-7", day: "tomorrow", time: "08:30", patientId: "patient-5", service: "Evaluación", psychologist: "Psic. Elena Ejemplo", confirmed: false },
  { id: "appointment-8", day: "tomorrow", time: "12:00", patientId: "patient-4", service: "Terapia familiar", psychologist: "Psic. Raúl Prueba", confirmed: false },
  { id: "appointment-9", day: "tomorrow", time: "10:30", patientId: "patient-1", service: "Terapia de lenguaje", psychologist: "Psic. Elena Ejemplo", confirmed: false },
  { id: "appointment-10", day: "tomorrow", time: "09:30", patientId: "patient-2", service: "Terapia individual", psychologist: "Psic. Raúl Prueba", confirmed: true },
];

export const SAMPLE_BALANCES: Balance[] = [
  { id: "balance-1", patientId: "patient-1", service: "Terapia individual", amount: 80 },
  { id: "balance-2", patientId: "patient-2", service: "Evaluación", amount: 150 },
  { id: "balance-3", patientId: "patient-3", service: "Terapia de lenguaje", amount: 70.5 },
  { id: "balance-4", patientId: "patient-4", service: "Terapia familiar", amount: 120 },
  { id: "balance-5", patientId: "patient-6", service: "Terapia individual", amount: 80 },
];
