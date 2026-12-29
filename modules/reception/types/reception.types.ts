export type Client = { id: string; fullName: string; phone: string };

export type Patient = {
  id: string;
  fullName: string;
  docType: "DNI" | "CE";
  docNumber: string;
  clientId: string;
};

export type Appointment = {
  id: string;
  day: "today" | "tomorrow";
  time: string;
  patientId: string;
  service: string;
  psychologist: string;
  confirmed: boolean;
};

export type Balance = { id: string; patientId: string; service: string; amount: number };

export type PatientMatch = { patient: Patient; client: Client };
