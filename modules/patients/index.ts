// Client-safe public API. Server-only reads live in ./server.
export { PatientIdentification } from "./components/PatientIdentification";
export { PatientsView } from "./components/PatientsView";
export type { Patient } from "./types/patients.types";
export { todayInLima } from "./utils/patientRules";
