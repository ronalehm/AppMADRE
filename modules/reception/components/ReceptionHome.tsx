import { Badge } from "@/components/ui/badge";

import { SAMPLE_APPOINTMENTS, SAMPLE_BALANCES, SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import { PatientSearch } from "./PatientSearch";
import { TodoList } from "./TodoList";

export function ReceptionHome() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">Inicio</h1>
      <Badge variant="outline">Datos de prueba</Badge>
      <PatientSearch patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />
      <TodoList
        appointments={SAMPLE_APPOINTMENTS}
        balances={SAMPLE_BALANCES}
        patients={SAMPLE_PATIENTS}
        clients={SAMPLE_CLIENTS}
      />
    </div>
  );
}
