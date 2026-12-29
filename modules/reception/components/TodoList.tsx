import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

import type { Appointment, Balance, Client, Patient } from "../types/reception.types";
import { findPeople } from "../utils/findPeople";
import { AppointmentCard } from "./AppointmentCard";

const MAX_VISIBLE = 3;
const DAYS = [
  { day: "today", label: "Hoy" },
  { day: "tomorrow", label: "Mañana" },
] as const;

type PeopleProps = { patients: Patient[]; clients: Client[] };

function byDayAndTime(a: Appointment, b: Appointment) {
  if (a.day !== b.day) return a.day === "today" ? -1 : 1;
  return a.time.localeCompare(b.time);
}

type LimitedListProps<T> = {
  items: T[];
  renderList: (items: T[]) => ReactNode;
};

function LimitedList<T>({ items, renderList }: LimitedListProps<T>) {
  const rest = items.slice(MAX_VISIBLE);

  return (
    <>
      {renderList(items.slice(0, MAX_VISIBLE))}
      {rest.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center rounded-lg text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Ver {rest.length} más
          </summary>
          <div className="space-y-2">{renderList(rest)}</div>
        </details>
      )}
    </>
  );
}

function CallList({ appointments, patients, clients }: PeopleProps & { appointments: Appointment[] }) {
  return DAYS.map(({ day, label }) => {
    const ofDay = appointments.filter((appointment) => appointment.day === day);
    if (ofDay.length === 0) return null;

    return (
      <div key={day} className="space-y-2">
        <h4 className="text-sm font-medium text-muted-foreground">{label}</h4>
        <LimitedList
          items={ofDay}
          renderList={(items) => (
            <ul className="space-y-2">
              {items.map((appointment) => {
                const people = findPeople(appointment.patientId, patients, clients);
                return people && <AppointmentCard key={appointment.id} appointment={appointment} people={people} />;
              })}
            </ul>
          )}
        />
      </div>
    );
  });
}

function BalanceList({ balances, patients, clients }: PeopleProps & { balances: Balance[] }) {
  return (
    <ul className="space-y-2">
      {balances.map((balance) => {
        const people = findPeople(balance.patientId, patients, clients);
        if (!people) return null;

        return (
          <li key={balance.id}>
            <Card size="sm">
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 break-words">
                  <p className="font-medium">Cliente: {people.client.fullName}</p>
                  <p>Paciente: {people.patient.fullName}</p>
                  <p className="text-muted-foreground">{balance.service}</p>
                </div>
                <p className="font-medium tabular-nums">S/ {balance.amount.toFixed(2)}</p>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

type TodoSectionProps = {
  id: string;
  title: string;
  children: ReactNode;
};

function TodoSection({ id, title, children }: TodoSectionProps) {
  return (
    <section aria-labelledby={id} className="min-w-0 space-y-2">
      <h3 id={id} className="font-medium">
        {title}
      </h3>
      {children}
    </section>
  );
}

type TodoListProps = PeopleProps & {
  appointments: Appointment[];
  balances: Balance[];
};

export function TodoList({ appointments, balances, patients, clients }: TodoListProps) {
  const calls = appointments.filter((appointment) => !appointment.confirmed).sort(byDayAndTime);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Por hacer</h2>
      {calls.length === 0 && balances.length === 0 ? (
        <p className="text-muted-foreground">Todo al día</p>
      ) : (
        <>
          {calls.length > 0 && (
            <TodoSection id="todo-calls" title="Por llamar">
              <CallList appointments={calls} patients={patients} clients={clients} />
            </TodoSection>
          )}
          {balances.length > 0 && (
            <TodoSection id="todo-balances" title="Por cobrar">
              <LimitedList
                items={balances}
                renderList={(items) => <BalanceList balances={items} patients={patients} clients={clients} />}
              />
            </TodoSection>
          )}
        </>
      )}
    </div>
  );
}
