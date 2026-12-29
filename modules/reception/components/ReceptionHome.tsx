import { Badge } from "@/components/ui/badge";

import { PatientSearch } from "./PatientSearch";
import { TodoList } from "./TodoList";

export function ReceptionHome() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">Inicio</h1>
      <Badge variant="outline">Datos de prueba</Badge>
      <PatientSearch />
      <TodoList />
    </div>
  );
}
