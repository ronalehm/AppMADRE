import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SAMPLE_APPOINTMENTS, SAMPLE_BALANCES, SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import { TodoList } from "./TodoList";

type ReceptionHomeProps = { canManagePatients: boolean };

export function ReceptionHome({ canManagePatients }: ReceptionHomeProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">Inicio</h1>
      {canManagePatients && (
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/attention/new" className={cn(buttonVariants(), "h-11")}>
            Nueva atención
          </Link>
          <Link href="/dashboard/patients" className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
            Pacientes
          </Link>
        </div>
      )}
      {/* Labels only the sample data below, never the real links above. */}
      <Badge variant="outline">Datos de prueba</Badge>
      <TodoList
        appointments={SAMPLE_APPOINTMENTS}
        balances={SAMPLE_BALANCES}
        patients={SAMPLE_PATIENTS}
        clients={SAMPLE_CLIENTS}
      />
    </div>
  );
}
