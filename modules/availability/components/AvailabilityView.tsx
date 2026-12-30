"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { saveScheduleAction } from "../actions/availability.actions";
import { scheduleSchema } from "../schemas/availability.schema";
import type { Interval, Professional, Schedule } from "../types/availability.types";

// Monday is 1.
const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

// A stable key per row, so removing one does not move what was typed to another.
type Row = Interval & { key: number };

const toRows = (schedule: Schedule): Row[] => schedule.map((interval, key) => ({ ...interval, key }));

function ScheduleEditor({ professionalId, schedule }: { professionalId: string; schedule: Schedule }) {
  const id = useId();
  const [expected, setExpected] = useState(schedule);
  const [rows, setRows] = useState(() => toRows(schedule));
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [pending, startSave] = useTransition();
  const nextKey = useRef(schedule.length);

  function change(next: Row[]) {
    setRows(next);
    setResult(undefined);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const intervals = rows.map(({ weekday, start, end }) => ({ weekday, start, end }));
    setResult(undefined);
    startSave(async () => {
      try {
        const response = await saveScheduleAction({ professionalId, intervals, expected });
        if (!response.ok) return setResult({ ok: false, message: response.error });

        // The server accepted it, so it parses: same order as the one stored.
        const saved = scheduleSchema.parse(intervals);
        setExpected(saved);
        setRows(toRows(saved));
        nextKey.current = saved.length;
        setResult({ ok: true, message: "Horario guardado." });
      } catch {
        setResult({ ok: false, message: GENERIC_ERROR });
      }
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-3">
        {WEEKDAYS.map((name, index) => {
          const weekday = index + 1;
          const day = name.toLowerCase();
          const ofDay = rows.filter((row) => row.weekday === weekday);

          return (
            <Card key={weekday}>
              <CardHeader>
                <CardTitle>
                  <h2>{name}</h2>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {ofDay.length === 0 && <p className="text-sm text-muted-foreground">Sin horario</p>}
                {ofDay.map((row, position) => (
                  <div key={row.key} className="flex flex-wrap items-end gap-2">
                    {(["start", "end"] as const).map((bound) => (
                      <div key={bound} className="flex flex-col gap-1">
                        <Label htmlFor={`${id}-${row.key}-${bound}`}>
                          {bound === "start" ? "Inicio" : "Fin"}
                          <span className="sr-only">{` ${day}, intervalo ${position + 1}`}</span>
                        </Label>
                        <Input
                          id={`${id}-${row.key}-${bound}`}
                          type="time"
                          required
                          className="h-11 w-32"
                          value={row[bound]}
                          onChange={(event) =>
                            change(
                              rows.map((other) =>
                                other.key === row.key ? { ...other, [bound]: event.target.value } : other,
                              ),
                            )
                          }
                        />
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="ghost"
                      className="size-11"
                      aria-label={`Quitar intervalo ${position + 1} del ${day}`}
                      onClick={() => change(rows.filter((other) => other.key !== row.key))}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 self-start"
                  aria-label={`Agregar intervalo el ${day}`}
                  onClick={() => change([...rows, { key: nextKey.current++, weekday, start: "", end: "" }])}
                >
                  <Plus aria-hidden />
                  Agregar intervalo
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </fieldset>

      {result && (
        <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm" : "text-sm text-destructive"}>
          {result.message}
        </p>
      )}
      <Button type="submit" className="h-11 self-start px-6" disabled={pending}>
        Guardar horario
      </Button>
    </form>
  );
}

function ProfessionalSelect({ professionals, value }: { professionals: Professional[]; value: string | null }) {
  const selectId = useId();
  const router = useRouter();
  const items = professionals.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={selectId}>Profesional</Label>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => next && router.replace(`/dashboard/availability?professional=${next}`)}
      >
        <SelectTrigger id={selectId} className="w-full data-[size=default]:h-11 sm:w-72">
          <SelectValue placeholder="Elige un profesional" />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} className="min-h-11">
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type AvailabilityViewProps = {
  // Only for those who manage anyone's week: it shows the selector.
  professionals?: Professional[];
  // Whose week is on screen; null until one is chosen.
  professional: Professional | null;
  schedule: Schedule;
};

export function AvailabilityView({ professionals, professional, schedule }: AvailabilityViewProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">{professionals ? "Disponibilidad" : "Mi horario"}</h1>
      {professionals &&
        (professionals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay profesionales registrados.</p>
        ) : (
          <ProfessionalSelect professionals={professionals} value={professional?.id ?? null} />
        ))}
      {professional && (
        // The key starts the editor over for another professional.
        <ScheduleEditor key={professional.id} professionalId={professional.id} schedule={schedule} />
      )}
    </div>
  );
}
