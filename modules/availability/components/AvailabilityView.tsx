"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";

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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { saveWeeksAction } from "../actions/availability.actions";
import { scheduleSchema } from "../schemas/availability.schema";
import type { Interval, Professional, Schedule, WeekState, WeekStatus } from "../types/availability.types";
import { sameBlock } from "../utils/calendar";
import { addDays, OPEN_WEEKS, scheduleKey, weekRange } from "../utils/weeks";
import { BlockEditor } from "./BlockEditor";
import { CopyDialog, type CopySource } from "./CopyDialog";
import { WeekCalendar, type WeekCalendarHandle } from "./WeekCalendar";

const STATUS_LABELS: Record<WeekStatus, string> = { none: "Sin enviar", draft: "Borrador", submitted: "Enviada" };
const MAX_WEEKS = 4;

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
const longMonth = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" });

function deadlineDay(weekStart: string) {
  const friday = addDays(weekStart, -3);
  return `${Number(friday.slice(8))} de ${longMonth.format(toDate(friday)).toLowerCase()}`;
}

type Option = "usual" | "previous" | "manual";
// What is on screen. `edited` is true while it holds changes made by hand.
type Draft = { schedule: Schedule; option: Option | null; edited: boolean };
// What «Deshacer» brings back. `editorBlock` is what the last change left, when it came from the editor.
type Undo = { draft: Draft; editorBlock?: Interval };

// Selecting a block scrolls it clear of the sticky day names above and of the editor below.
const CALENDAR_AREA =
  "isolate [&_[data-block]_button]:scroll-mt-28 [&_[data-block]_button]:scroll-mb-64 lg:[&_[data-block]_button]:scroll-mb-32";

const focusOnMount = (node: HTMLElement | null) => node?.focus();

// RN-10: a week without a record opens with the usual schedule, if there is one.
function initialDraft({ locked, status, intervals, usual }: WeekState): Draft {
  if (locked || status !== "none") return { schedule: intervals, option: null, edited: false };
  return { schedule: usual?.intervals ?? [], option: usual ? "usual" : "manual", edited: false };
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
  const [undo, setUndo] = useState<Undo>();
  const [undone, setUndone] = useState(false);
  const [block, setBlock] = useState<Interval | null>(null);
  const [copying, setCopying] = useState<CopySource>();
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [requested, setRequested] = useState<string>();
  const [pending, startSave] = useTransition();
  const calendar = useRef<WeekCalendarHandle>(null);
  const calendarArea = useRef<HTMLDivElement>(null);
  const startInput = useRef<HTMLInputElement>(null);
  const focusStart = useRef(false);

  // Saving revalidates the page: what the server sends replaces the weeks, not what is on screen.
  if (loaded !== synced) {
    setSynced(loaded);
    setWeeks(loaded);
  }

  const { schedule, option } = draft;
  const editable = !week.locked;
  const canEdit = editable && !pending;
  const expired = weeks.indexOf(week) < weeks.length - OPEN_WEEKS;
  const range = weekRange(week.weekStart);
  const origin = originText(week, option, isOwn);
  const targets = weeks.filter((other) => !other.locked && applyTo.includes(other.weekStart));
  const replaced = targets.filter(
    (other) => other.status !== "none" && scheduleKey(other.intervals) !== scheduleKey(schedule),
  );
  const validTargets = targets.length >= 1 && targets.length <= MAX_WEEKS;

  useEffect(() => {
    // The editor may not be on screen yet when a block is opened with the keyboard.
    if (!focusStart.current || !startInput.current) return;
    focusStart.current = false;
    startInput.current.focus();
  });

  useEffect(() => {
    const button = calendarArea.current?.querySelector('[data-block] button[aria-pressed="true"]');
    button?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [block]);

  // Whatever was selected, offered to undo or said belongs to the content being left.
  function settle() {
    setBlock(null);
    setCopying(undefined);
    setUndone(false);
    setResult(undefined);
    calendar.current?.clearMessage();
  }

  function open(weekStart: string) {
    const next = weeks.find((other) => other.weekStart === weekStart);
    if (!next) return;
    setSelected(weekStart);
    setDraft(initialDraft(next));
    setApplyTo([weekStart]);
    setUndo(undefined);
    settle();
  }

  function choose(weekStart: string) {
    if (weekStart === week.weekStart) return;
    if (scheduleKey(schedule) !== scheduleKey(initialDraft(week).schedule)) return setRequested(weekStart);
    open(weekStart);
  }

  // Every change made on the calendar. Consecutive ones of a block in the editor are undone at once (RN-17).
  function change(next: Schedule, editorBlock?: Interval) {
    if (scheduleKey(next) === scheduleKey(schedule)) return;
    const grouped = editorBlock && block && undo?.editorBlock && sameBlock(undo.editorBlock, block);
    const before = grouped ? undo.draft : draft;
    // Typing the previous value back leaves nothing to undo.
    setUndo(scheduleKey(before.schedule) === scheduleKey(next) ? undefined : { draft: before, editorBlock });
    setDraft({ schedule: next, option, edited: true });
    // A copy of a day may replace the selected block; whoever moves it selects its new value afterwards.
    setBlock((current) => (current && next.some((other) => sameBlock(other, current)) ? current : null));
    setUndone(false);
    setResult(undefined);
  }

  // The grid announces its own edits; the editor and the copy dialog go through here.
  function changeOutside(next: Schedule, editorBlock?: Interval) {
    calendar.current?.announce(next);
    change(next, editorBlock);
  }

  function select(next: Interval | null, options?: { focusEditor: boolean }) {
    setBlock(next);
    // Selecting again starts another change.
    setUndo((current) => current && { draft: current.draft });
    if (!options?.focusEditor) return;
    if (startInput.current) startInput.current.focus();
    else focusStart.current = true;
  }

  function startFrom(next: Option) {
    const suggested = next === "manual" ? [] : (week[next]?.intervals ?? []);
    // Only what was typed or stored is worth bringing back; a suggestion is one press away.
    if (draft.edited || (option === null && week.status !== "none")) setUndo({ draft });
    setDraft({ schedule: suggested, option: next, edited: false });
    settle();
  }

  function restore(previous: Draft) {
    setDraft(previous);
    setUndo(undefined);
    settle();
    setUndone(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = submitter?.value === "draft" ? "draft" : "submit";
    const sent = intent === "draft" ? [week] : targets;
    const intervals = schedule;
    setBlock(null);
    setUndone(false);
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
          setDraft({ schedule: saved, option: null, edited: false });
        }
        setUndo(undefined);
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
          </div>
        )}

        <div ref={calendarArea} className={CALENDAR_AREA}>
          <WeekCalendar
            ref={calendar}
            weekStart={week.weekStart}
            schedule={schedule}
            selected={block}
            onChange={change}
            onSelect={select}
            onCopyDay={(weekday) => setCopying({ weekday })}
            readOnly={!editable}
            disabled={pending}
            actions={
              <>
                {undone && (
                  <p ref={focusOnMount} tabIndex={-1} className="rounded-md px-1 text-sm focus-visible:ring-3">
                    Cambio deshecho.
                  </p>
                )}
                {undo && (
                  <Button type="button" variant="outline" className="h-11" onClick={() => restore(undo.draft)}>
                    Deshacer
                  </Button>
                )}
              </>
            }
          />
        </div>

        {canEdit && block && (
          <BlockEditor
            schedule={schedule}
            block={block}
            weekStart={week.weekStart}
            startRef={startInput}
            onChange={(next, edited) => {
              changeOutside(next, edited);
              setBlock(edited);
            }}
            onRemove={(next) => {
              changeOutside(next);
              setBlock(null);
              calendar.current?.focusAdd(block.weekday);
            }}
            onCopy={() => setCopying({ block })}
            onClose={() => {
              select(null);
              calendar.current?.focusBlock(block);
            }}
          />
        )}

        {canEdit && copying && (
          <CopyDialog
            schedule={schedule}
            weekStart={week.weekStart}
            source={copying}
            onCopy={(next) => changeOutside(next)}
            onClose={() => setCopying(undefined)}
          />
        )}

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
            {schedule.length === 0 && <p className="text-sm">Enviarás la semana sin horarios.</p>}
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
