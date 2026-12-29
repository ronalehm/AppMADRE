"use client";

import { Check } from "lucide-react";
import { useId, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { Appointment, Client, Patient } from "../types/reception.types";
import { findPeople } from "../utils/findPeople";
import { AppointmentCard } from "./AppointmentCard";

const DAYS: { day: Appointment["day"]; label: string }[] = [
  { day: "today", label: "Hoy" },
  { day: "tomorrow", label: "Mañana" },
];

const ALL = "all";

type AgendaViewProps = { appointments: Appointment[]; patients: Patient[]; clients: Client[] };

export function AgendaView({ appointments, patients, clients }: AgendaViewProps) {
  const selectId = useId();
  const [day, setDay] = useState<Appointment["day"]>("today");
  const [psychologist, setPsychologist] = useState(ALL);

  // An appointment without a known patient and client is neither shown nor counted.
  const known = appointments.flatMap((appointment) => {
    const people = findPeople(appointment.patientId, patients, clients);
    return people ? [{ appointment, people }] : [];
  });
  const psychologists = [...new Set(known.map(({ appointment }) => appointment.psychologist))];
  const options = [
    { value: ALL, label: "Todos" },
    ...psychologists.map((name) => ({ value: name, label: name })),
  ];
  const visible = known
    .filter(({ appointment }) => appointment.day === day)
    .filter(({ appointment }) => psychologist === ALL || appointment.psychologist === psychologist)
    .sort((a, b) => a.appointment.time.localeCompare(b.appointment.time));
  const count = visible.length === 1 ? "1 cita" : `${visible.length} citas`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">Agenda</h1>
      <Badge variant="outline">Datos de prueba</Badge>
      <ToggleGroup
        aria-label="Día"
        variant="outline"
        value={[day]}
        onValueChange={(value: string[]) => {
          // Pressing the marked option again must not unmark it: one day is always selected.
          const next = value[0] as Appointment["day"] | undefined;
          if (next) setDay(next);
        }}
      >
        {DAYS.map((option) => (
          <ToggleGroupItem
            key={option.day}
            value={option.day}
            className="h-11 min-w-24 px-4 aria-pressed:border-foreground aria-pressed:font-semibold"
          >
            {day === option.day && <Check aria-hidden />}
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex flex-col gap-2">
        <Label htmlFor={selectId}>Psicólogo</Label>
        <Select
          items={options}
          value={psychologist}
          onValueChange={(value) => value && setPsychologist(value)}
        >
          <SelectTrigger id={selectId} className="w-full data-[size=default]:h-11 sm:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value} className="min-h-11">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {visible.length === 0 ? "No hay citas" : count}
      </p>
      {visible.length > 0 && (
        <ul className="flex flex-col gap-2">
          {visible.map(({ appointment, people }) => (
            <AppointmentCard key={appointment.id} appointment={appointment} people={people} />
          ))}
        </ul>
      )}
    </div>
  );
}
