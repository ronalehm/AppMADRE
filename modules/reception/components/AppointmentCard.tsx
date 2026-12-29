import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import type { Appointment, PatientMatch } from "../types/reception.types";

type AppointmentCardProps = { appointment: Appointment; people: PatientMatch };

export function AppointmentCard({ appointment, people }: AppointmentCardProps) {
  const { patient, client } = people;

  return (
    <li>
      <Card size="sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 break-words">
            <Badge variant="secondary">{appointment.time}</Badge>
            <p className="font-medium">Paciente: {patient.fullName}</p>
            <p className="text-muted-foreground">
              {appointment.service} · {appointment.psychologist}
            </p>
            <p>
              Cliente: {client.fullName} · {client.phone}
            </p>
          </div>
          <a
            href={`tel:${client.phone.replace(/\s/g, "")}`}
            aria-label={`Llamar a ${client.fullName}`}
            className={buttonVariants({ variant: "outline", className: "h-11 min-w-11 px-4" })}
          >
            Llamar
          </a>
        </CardContent>
      </Card>
    </li>
  );
}
