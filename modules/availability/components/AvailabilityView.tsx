"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { saveWeeksAction } from "../actions/availability.actions";
import { scheduleSchema } from "../schemas/availability.schema";
import type { Interval, Professional, Schedule, WeekState, WeekStatus } from "../types/availability.types";
import { addDays, dayLabel, OPEN_WEEKS, scheduleKey, weekRange } from "../utils/weeks";

// Monday is 1.
const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const STATUS_LABELS: Record<WeekStatus, string> = { none: "Sin enviar", draft: "Borrador", submitted: "Enviada" };
const MAX_WEEKS = 4;

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
const longMonth = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" });

function deadlineDay(weekStart: string) {
  const friday = addDays(weekStart, -3);
  return `${Number(friday.slice(8))} de ${longMonth.format(toDate(friday)).toLowerCase()}`;
}

// A stable key per row, so removing one does not move what was typed to another.
type Row = Interval & { key: number };
type Option = "usual" | "previous" | "manual";
// What is on screen. `edited` is true while it holds something typed by hand.
type Draft = { rows: Row[]; option: Option | null; edited: boolean };

const toRows = (schedule: Schedule): Row[] => schedule.map((interval, key) => ({ ...interval, key }));
const toIntervals = (rows: Row[]) => rows.map(({ weekday, start, end }) => ({ weekday, start, end }));

// RN-10: a week without a record opens with the usual schedule, if there is one.
function initialDraft({ locked, status, intervals, usual }: WeekState): Draft {
  if (locked || status !== "none") return { rows: toRows(intervals), option: null, edited: false };
  return { rows: toRows(usual?.intervals ?? []), option: usual ? "usual" : "manual", edited: false };
}

function originText({ usual, previous }: WeekState, option: Option | null, isOwn: boolean) {
  if (option === "usual" && usual) {
    const subject = isOwn ? "Tu horario habitual" : "Horario habitual";
    return usual.from === "recurring"
      ? `${subject} registrado. Aún no enviado.`
      : `${subject}, tomado de la semana del ${weekRange(usual.from)}. Aún no enviado.`;
  }
  if (option === "previous" && previous) return `Copiado de la semana del ${weekRange(previous.from)}. Aún no enviado.`;
  return null;
}

type WeekPlannerProps = {
  professionalId: string;
  weeks: WeekState[];
  initialWeek?: string;
  isOwn: boolean;
};

function WeekPlanner({ professionalId, weeks: loaded, initialWeek, isOwn }: WeekPlannerProps) {
  const id = useId();
  const [synced, setSynced] = useState(loaded);
  const [weeks, setWeeks] = useState(loaded);
  const [selected, setSelected] = useState(() => {
    // The last shown weeks are the open ones (RN-03), so the browser clock never decides what expired.
    const open = loaded.slice(-OPEN_WEEKS);
    const found =
      loaded.find((week) => week.weekStart === initialWeek) ??
      open.find((week) => week.status !== "submitted") ??
      open[0];
    return found.weekStart;
  });
  const week = weeks.find((other) => other.weekStart === selected) ?? weeks[0];
  const [draft, setDraft] = useState(() => initialDraft(week));
  const [applyTo, setApplyTo] = useState([week.weekStart]);
  const [undo, setUndo] = useState<Draft>();
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [requested, setRequested] = useState<string>();
  const [pending, startSave] = useTransition();
  // Above anything a loaded schedule can use (500 intervals at most).
  const nextKey = useRef(500);

  // Saving revalidates the page: what the server sends replaces the weeks, not what is on screen.
  if (loaded !== synced) {
    setSynced(loaded);
    setWeeks(loaded);
  }

  const { rows, option } = draft;
  const editable = !week.locked;
  const expired = weeks.indexOf(week) < weeks.length - OPEN_WEEKS;
  const range = weekRange(week.weekStart);
  const origin = originText(week, option, isOwn);
  const targets = weeks.filter((other) => !other.locked && applyTo.includes(other.weekStart));
  const replaced = targets.filter(
    (other) => other.status !== "none" && scheduleKey(other.intervals) !== scheduleKey(rows),
  );
  const validTargets = targets.length >= 1 && targets.length <= MAX_WEEKS;

  function open(weekStart: string) {
    const next = weeks.find((other) => other.weekStart === weekStart);
    if (!next) return;
    setSelected(weekStart);
    setDraft(initialDraft(next));
    setApplyTo([weekStart]);
    setUndo(undefined);
    setResult(undefined);
  }

  function choose(weekStart: string) {
    if (weekStart === week.weekStart) return;
    if (scheduleKey(rows) !== scheduleKey(initialDraft(week).rows)) return setRequested(weekStart);
    open(weekStart);
  }

  function edit(next: Row[]) {
    setDraft({ rows: next, option, edited: true });
    setUndo(undefined);
    setResult(undefined);
  }

  function startFrom(next: Option) {
    const schedule = next === "manual" ? [] : (week[next]?.intervals ?? []);
    // Only what was typed or stored is worth bringing back; a suggestion is one press away.
    if (draft.edited || (option === null && week.status !== "none")) setUndo(draft);
    setDraft({ rows: toRows(schedule), option: next, edited: false });
    setResult(undefined);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = submitter?.value === "draft" ? "draft" : "submit";
    const sent = intent === "draft" ? [week] : targets;
    const intervals = toIntervals(rows);
    setResult(undefined);
    startSave(async () => {
      try {
        const response = await saveWeeksAction({
          professionalId,
          intent,
          intervals,
          weeks: sent.map(({ weekStart, revision }) => ({ weekStart, revision })),
        });
        if (!response.ok) return setResult({ ok: false, message: response.error });

        // The server accepted it, so it parses: same order as the one stored.
        const saved = scheduleSchema.parse(intervals);
        const status = intent === "draft" ? "draft" : "submitted";
        setWeeks((current) =>
          current.map((other) => {
            const before = sent.find((item) => item.weekStart === other.weekStart);
            if (!before) return other;
            // Same rule as the write: saving what is already stored does not raise the revision.
            const unchanged = before.status === status && scheduleKey(before.intervals) === scheduleKey(saved);
            return { ...other, status, intervals: saved, revision: before.revision + (unchanged ? 0 : 1) };
          }),
        );
        if (sent.some((other) => other.weekStart === week.weekStart)) {
          setDraft({ rows: toRows(saved), option: null, edited: false });
          setUndo(undefined);
        }
        setResult({
          ok: true,
          message:
            intent === "draft"
              ? "Borrador guardado."
              : `Horario enviado para ${sent.map((other) => weekRange(other.weekStart)).join(", ")}.`,
        });
      } catch {
        setResult({ ok: false, message: GENERIC_ERROR });
      }
    });
  }

  const itemClass = "h-auto min-h-11 aria-pressed:border-primary";

  return (
    <form onSubmit={save} className="flex min-w-0 flex-col gap-4">
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-2">
          <ToggleGroup
            aria-label="Semana"
            variant="outline"
            className="w-full flex-wrap"
            value={[week.weekStart]}
            onValueChange={([next]) => next && choose(next as string)}
          >
            {weeks.map((other, index) => {
              const late = index < weeks.length - OPEN_WEEKS;
              return (
                <ToggleGroupItem
                  key={other.weekStart}
                  value={other.weekStart}
                  className={`${itemClass} flex-col gap-1 py-2`}
                  aria-label={`Semana del ${weekRange(other.weekStart)}, ${STATUS_LABELS[other.status]}${late ? ", Plazo vencido" : ""}`}
                >
                  <span>{weekRange(other.weekStart)}</span>
                  <Badge variant={other.status === "submitted" ? "default" : "secondary"}>
                    {STATUS_LABELS[other.status]}
                  </Badge>
                  {late && <Badge variant="destructive">Plazo vencido</Badge>}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
          <p className="text-sm text-muted-foreground">
            {!expired
              ? `Envía antes del viernes ${deadlineDay(week.weekStart)} a las 18:00.`
              : editable
                ? "El plazo de esta semana venció."
                : `El plazo de la semana del ${range} venció. Pide a recepción que lo cargue.`}
          </p>
        </div>

        {editable && (
          <div className="flex flex-col gap-2">
            <p id={`${id}-start`} className="text-sm font-medium">
              Partir de
            </p>
            <ToggleGroup
              aria-labelledby={`${id}-start`}
              variant="outline"
              className="w-full flex-wrap"
              value={option ? [option] : []}
              onValueChange={([next]) => next && startFrom(next as Option)}
            >
              <ToggleGroupItem value="usual" className={itemClass} disabled={!week.usual}>
                {isOwn ? "Mi horario habitual" : "Horario habitual"}
              </ToggleGroupItem>
              <ToggleGroupItem value="previous" className={itemClass} disabled={!week.previous}>
                Semana anterior
              </ToggleGroupItem>
              <ToggleGroupItem value="manual" className={itemClass}>
                Armar manualmente
              </ToggleGroupItem>
            </ToggleGroup>
            {origin && <p className="text-sm text-muted-foreground">{origin}</p>}
            {undo && (
              <Button
                type="button"
                variant="outline"
                className="h-11 self-start"
                onClick={() => {
                  setDraft(undo);
                  setUndo(undefined);
                  setResult(undefined);
                }}
              >
                Deshacer
              </Button>
            )}
          </div>
        )}

        {WEEKDAYS.map((name, index) => {
          const weekday = index + 1;
          const date = dayLabel(addDays(week.weekStart, index));
          const day = `${name.toLowerCase()} ${date}`;
          const ofDay = rows.filter((row) => row.weekday === weekday);

          return (
            <Card key={weekday}>
              <CardHeader>
                <CardTitle>
                  <h2>{`${name} ${date}`}</h2>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {ofDay.length === 0 && <p className="text-sm text-muted-foreground">Sin horario</p>}
                {ofDay.map((row, position) =>
                  editable ? (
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
                              edit(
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
                        onClick={() => edit(rows.filter((other) => other.key !== row.key))}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  ) : (
                    <p key={row.key} className="text-sm">{`${row.start} a ${row.end}`}</p>
                  ),
                )}
                {editable && (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 self-start"
                    aria-label={`Agregar intervalo el ${day}`}
                    onClick={() => edit([...rows, { key: nextKey.current++, weekday, start: "", end: "" }])}
                  >
                    <Plus aria-hidden />
                    Agregar intervalo
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}

        {editable && (
          <div className="flex flex-col gap-2">
            <p id={`${id}-apply`} className="text-sm font-medium">
              Aplicar a
            </p>
            <ToggleGroup
              multiple
              aria-labelledby={`${id}-apply`}
              variant="outline"
              className="w-full flex-wrap"
              value={applyTo}
              onValueChange={(next) => {
                setApplyTo(next as string[]);
                setResult(undefined);
              }}
            >
              {weeks
                .filter((other) => !other.locked)
                .map((other) => (
                  <ToggleGroupItem
                    key={other.weekStart}
                    value={other.weekStart}
                    className={itemClass}
                    aria-label={`Aplicar a la semana del ${weekRange(other.weekStart)}`}
                  >
                    {weekRange(other.weekStart)}
                  </ToggleGroupItem>
                ))}
            </ToggleGroup>
            <Button
              type="button"
              variant="ghost"
              className="h-11 self-start"
              onClick={() => {
                setApplyTo(weeks.slice(-OPEN_WEEKS).map((other) => other.weekStart));
                setResult(undefined);
              }}
            >
              Las 4 semanas
            </Button>
            {!validTargets && <p className="text-sm text-destructive">{`Elige de 1 a ${MAX_WEEKS} semanas.`}</p>}
            {replaced.length > 0 && (
              <p className="text-sm">
                {`Se reemplazará el horario de: ${replaced.map((other) => weekRange(other.weekStart)).join(", ")}.`}
              </p>
            )}
            {rows.length === 0 && <p className="text-sm">Enviarás la semana sin horarios.</p>}
          </div>
        )}
      </fieldset>

      {result && (
        <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm" : "text-sm text-destructive"}>
          {result.message}
        </p>
      )}
      {editable && (
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="h-11 px-6" disabled={pending || !validTargets}>
            Enviar horario
          </Button>
          {week.status !== "submitted" && (
            <Button type="submit" value="draft" variant="outline" className="h-11" disabled={pending}>
              Guardar borrador
            </Button>
          )}
        </div>
      )}

      <AlertDialog open={requested !== undefined} onOpenChange={(next) => !next && setRequested(undefined)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cambiar de semana?</AlertDialogTitle>
            <AlertDialogDescription>
              {`Los cambios sin guardar de la semana del ${range} se perderán.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              className="h-11"
              onClick={() => {
                if (requested) open(requested);
                setRequested(undefined);
              }}
            >
              Cambiar de semana
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
  // Whose weeks are on screen; null until one is chosen.
  professional: Professional | null;
  // The shown weeks of that professional, oldest first.
  weeks: WeekState[];
  // Week to open on, when it is one of the shown.
  initialWeek?: string;
  // Whether the weeks are the actor's own, which decides how the texts address the person.
  isOwn?: boolean;
};

export function AvailabilityView({
  professionals,
  professional,
  weeks,
  initialWeek,
  isOwn = professionals === undefined,
}: AvailabilityViewProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">{professionals ? "Disponibilidad" : "Mi horario"}</h1>
      {professionals &&
        (professionals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay profesionales registrados.</p>
        ) : (
          <ProfessionalSelect professionals={professionals} value={professional?.id ?? null} />
        ))}
      {professional && weeks.length > 0 && (
        // The key starts over for another professional or another week asked for.
        <WeekPlanner
          key={`${professional.id} ${initialWeek ?? ""}`}
          professionalId={professional.id}
          weeks={weeks}
          initialWeek={initialWeek}
          isOwn={isOwn}
        />
      )}
    </div>
  );
}
