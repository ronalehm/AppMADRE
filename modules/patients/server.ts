import "server-only";

// Server-only entry point for the page. index.ts stays client-safe and does not re-export this.
export { listPatients } from "./services/patients.service";
export { todayInLima } from "./utils/patientRules";
