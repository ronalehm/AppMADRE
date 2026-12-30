"use client";

import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";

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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import { saveWeeksAction } from "../actions/availability.actions";
import { scheduleSchema } from "../schemas/availability.schema";
import type {
  ActionResult,
  Interval,
  Professional,
  Schedule,
  WeekState,
  WeekStatus,
} from "../types/availability.types";
import { sameBlock } from "../utils/calendar";
import { addDays, dayLabel, OPEN_WEEKS, scheduleKey, weekRange } from "../utils/weeks";
import { BlockEditor } from "./BlockEditor";
import { CopyDialog, type CopySource } from "./CopyDialog";
import { SendDialog } from "./SendDialog";
import { WeekCalendar, type WeekCalendarHandle } from "./WeekCalendar";

const STATUS_LABELS: Record<WeekStatus, string> = { none: "Sin enviar", draft: "Borrador", submitted: "Enviada" };

const statusLabel = ({ past, status }: WeekState) => (past && status === "none" ? "Sin registro" : STATUS_LABELS[status]);

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);
const longMonth = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "UTC" });

function deadlineDay(weekStart: string) {
  const friday = addDays(weekStart, -3);
  return `${Number(friday.slice(8))} de ${longMonth.format(toDate(friday)).toLowerCase()}`;
}

// Always the time in Lima, whatever the zone of the browser is.
const sentDay = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", timeZone: "America/Lima" });
const sentTime = new Intl.DateTimeFormat("es-PE", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Lima",
});

function sentText(submittedAt: string) {
  const instant = new Date(submittedAt);
  return `Enviada el ${sentDay.format(instant).toLowerCase()} a las ${sentTime.format(instant)}.`;
}

type Option = "usual" | "previous" | "manual";
// What is being edited, and what it was loaded with; null for what is stored.
type Draft = { schedule: Schedule; option: Option | null };
// What the send dialog was opened with. It does not change while the dialog is open, whatever the server sends.
type Sending = { title: string; weeks: WeekState[]; schedule: Schedule; sent: Schedule | null; done: boolean };

// The focused block stays clear of the bar at the bottom.
const CALENDAR_AREA = "isolate [&_[data-block]_button]:scroll-mb-60";

// The bar that stays at the bottom. It is in the flow, so at the end of the page nothing is left under it. The one of
// a week being edited is there at every width; the main action only below 640px, and above it in the header.
const BOTTOM_BAR =
  "sticky bottom-0 z-10 order-last border-t bg-background pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]";
const NARROW_BOTTOM_BAR =
  "max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:order-last max-sm:border-t max-sm:bg-background max-sm:pt-2 max-sm:pb-[calc(0.5rem+env(safe-area-inset-bottom))]";
// Below 640px it goes from edge to edge of the page, over the padding of the dashboard.
const EDGE_TO_EDGE = "max-sm:-mx-4 max-sm:-mb-8 max-sm:w-[calc(100%+2rem)] max-sm:px-4";

const focusOnMount = (node: HTMLElement | null) => node?.focus();

// RN-10: a week without a record opens with the usual schedule, if there is one.
function initialDraft({ locked, status, intervals, usual }: WeekState): Draft {
  if (locked || status !== "none") return { schedule: intervals, option: null };
  return { schedule: usual?.intervals ?? [], option: usual ? "usual" : "manual" };
}

// RN-34: the one line that says what the week was loaded with.
function originText(week: WeekState, option: Option | null, isOwn: boolean) {
  const { status, submittedAt, usual, previous, past } = week;
  // Empty from sending until the server says when.
  if (status === "submitted") return submittedAt && sentText(submittedAt);
  if (past) return status === "none" ? "No hay horario registrado para esta semana." : null;
  if (option === "usual" && usual) {
    const name = isOwn ? "tu horario habitual" : "el horario habitual";
    return usual.from === "recurring"
      ? `Cargada con ${name} registrado.`
      : `Cargada con ${name} (semana del ${weekRange(usual.from)}).`;
  }
  if (option === "previous" && previous) return `Copiada de la semana del ${weekRange(previous.from)}.`;
  if (option === "manual") return "La semana empieza vacía.";
  return status === "draft" ? `Cargada con ${isOwn ? "tu" : "el"} borrador.` : null;
}

// RN-02 to RN-04: one line about the deadline. A sent week that cannot be changed only shows its date (RN-27).
function deadlineText({ weekStart, status, locked, past }: WeekState, expired: boolean) {
  if (past) return "Semana pasada. Solo lectura.";
  if (!expired) {
    return status === "submitted"
      ? `Puedes actualizarlo hasta el viernes ${deadlineDay(weekStart)} a las 18:00.`
      : `Envía antes del viernes ${deadlineDay(weekStart)} a las 18:00.`;
  }
  if (!locked) return "El plazo de esta semana venció.";
  if (status === "submitted") return null;
  return `El plazo de la semana del ${weekRange(weekStart)} venció. Pide a recepción que lo cargue.`;
}

// The weeks once these were saved. The new reading of the server can come before the answer of the action: then it
// stays, and otherwise the week has no date until it comes (RN-31).
function withSaved(
  current: WeekState[],
  before: WeekState[],
  saved: WeekState[],
  status: "draft" | "submitted",
  intervals: Schedule,
) {
  return current.map((week) => {
    const old = saved.find((other) => other.weekStart === week.weekStart);
    if (!old) return week;
    // Same rule as the write: saving what is already stored does not raise the revision.
    const unchanged = old.status === status && scheduleKey(old.intervals) === scheduleKey(intervals);
    const revision = old.revision + (unchanged ? 0 : 1);
    if (current !== before && week.status === status && week.revision >= revision) return week;
    return { ...week, status, intervals, revision, submittedAt: null };
  });
}

type OptionsMenuProps = {
  week: WeekState;
  // Only a week being edited offers more than the 24 hours.
  editing: boolean;
  isOwn: boolean;
  disabled: boolean;
  fullDay: boolean;
  onFullDay: (fullDay: boolean) => void;
  onStart: (option: Option) => void;
  onSaveDraft: () => void;
};

const MENU_ITEM = "min-h-11 px-3";

// Everything out of the happy path (RN-34), with its help.
function OptionsMenu({
  week,
  editing,
  isOwn,
  disabled,
  fullDay,
  onFullDay,
  onStart,
  onSaveDraft,
}: OptionsMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [helping, setHelping] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={trigger}
          disabled={disabled}
          aria-label="Más opciones"
          title="Más opciones"
          render={<Button type="button" variant="ghost" size="icon" className="size-11" />}
        >
          <Ellipsis aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {editing && (
            <>
              <DropdownMenuItem className={MENU_ITEM} disabled={!week.usual} onClick={() => onStart("usual")}>
                {isOwn ? "Usar mi horario habitual" : "Usar el horario habitual"}
              </DropdownMenuItem>
              <DropdownMenuItem className={MENU_ITEM} disabled={!week.previous} onClick={() => onStart("previous")}>
                Copiar la semana anterior
              </DropdownMenuItem>
              <DropdownMenuItem className={MENU_ITEM} onClick={() => onStart("manual")}>
                Vaciar la semana
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {week.status !== "submitted" && (
                <DropdownMenuItem className={MENU_ITEM} onClick={onSaveDraft}>
                  Guardar borrador
                </DropdownMenuItem>
              )}
            </>
          )}
          <DropdownMenuCheckboxItem
            className={cn(MENU_ITEM, "pr-8")}
            closeOnClick
            checked={fullDay}
            onCheckedChange={onFullDay}
          >
            Ver las 24 horas
          </DropdownMenuCheckboxItem>
          {editing && (
            <DropdownMenuItem className={MENU_ITEM} onClick={() => setHelping(true)}>
              Ayuda
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={helping} onOpenChange={setHelping}>
        <DialogContent showCloseButton={false} finalFocus={trigger}>
          <DialogHeader>
            <DialogTitle>Ayuda del calendario</DialogTitle>
          </DialogHeader>
          <DialogDescription render={<div />} className="flex flex-col gap-2">
            <p>Toca o haz clic en un espacio vacío para agregar un turno de 40 minutos.</p>
            <p>Toca un turno para cambiar su día o sus horas, copiarlo o quitarlo.</p>
            <p>
              Con ratón, arrastra en un espacio vacío para crear, arrastra un turno para moverlo y sus bordes para
              cambiar su duración. En pantalla táctil, un turno se puede arrastrar después de abrir y cerrar su editor.
            </p>
            <p>
              Con teclado, Enter abre el editor, las flechas mueven el turno, Shift con arriba o abajo cambia el fin y
              Supr lo quita.
            </p>
          </DialogDescription>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" className="h-11" />}>Cerrar</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const SCOPE_ITEM = "h-auto min-h-11 min-w-0 px-2 aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:shadow-sm sm:px-3";

type ScopeToggleProps = {
  // The consecutive weeks that can be sent, from the one on screen; 2 or more.
  weeks: WeekState[];
  repeat: boolean;
  disabled: boolean;
  onChange: (repeat: boolean) => void;
};

// How many weeks to send (RN-33). It writes nothing.
function ScopeToggle({ weeks, repeat, disabled, onChange }: ScopeToggleProps) {
  const text = `Repetir ${weeks.length} semanas`;
  const lastDay = addDays(weeks[weeks.length - 1].weekStart, 6);

  return (
    <ToggleGroup
      aria-label="Enviar a"
      spacing={1}
      className="grid w-full grid-cols-2 bg-secondary p-1 sm:flex sm:w-fit"
      disabled={disabled}
      value={[repeat ? "repeat" : "one"]}
      // Pressing the chosen one again does not leave the group without a choice.
      onValueChange={([value]) => value && onChange(value === "repeat")}
    >
      <ToggleGroupItem value="one" className={SCOPE_ITEM}>
        Solo esta semana
      </ToggleGroupItem>
      <ToggleGroupItem
        value="repeat"
        className={SCOPE_ITEM}
        aria-label={`${text}, del ${dayLabel(weeks[0].weekStart)} al ${dayLabel(lastDay)}`}
      >
        {text}
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

type WeekArrowProps = { label: string; disabled: boolean; onClick: () => void; children: ReactNode };

function WeekArrow({ label, disabled, onClick, children }: WeekArrowProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="size-11 aria-disabled:pointer-events-none aria-disabled:opacity-50"
      aria-label={label}
      title={label}
      disabled={disabled}
      // Reaching either end does not lose the focus.
      focusableWhenDisabled
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

type WeekPlannerProps = {
  professionalId: string;
  // Consecutive, oldest first: the past ones, the current one and those that follow (RN-03, RN-36).
  weeks: WeekState[];
  initialWeek?: string;
  isOwn: boolean;
};

function WeekPlanner({ professionalId, weeks: loaded, initialWeek, isOwn }: WeekPlannerProps) {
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
  const index = Math.max(
    weeks.findIndex((other) => other.weekStart === selected),
    0,
  );
  const week = weeks[index];
  const [draft, setDraft] = useState(() => initialDraft(week));
  // «Editar semana» was pressed on a sent week (RN-28).
  const [reopened, setReopened] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [fullDay, setFullDay] = useState(false);
  // What «Deshacer» brings back (RN-17).
  const [undo, setUndo] = useState<Draft>();
  const [undone, setUndone] = useState(false);
  const [block, setBlock] = useState<Interval | null>(null);
  const [editor, setEditor] = useState<{ block: Interval; focusStart: boolean }>();
  const [copying, setCopying] = useState<CopySource>();
  const [sending, setSending] = useState<Sending>();
  const [discarding, setDiscarding] = useState(false);
  // How saving a draft went; sending says it in its dialog.
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [requested, setRequested] = useState<string>();
  const [pending, startSave] = useTransition();
  const calendar = useRef<WeekCalendarHandle>(null);
  const weekTrigger = useRef<HTMLButtonElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const focusEdit = useRef(false);

  // Saving revalidates the page: what the server sends replaces the weeks, not what is being edited. A reading
  // older than what was just saved does not bring the previous content or date back.
  if (loaded !== synced) {
    setSynced(loaded);
    setWeeks(
      loaded.map((next) => {
        const current = weeks.find((other) => other.weekStart === next.weekStart);
        return current && current.revision > next.revision ? current : next;
      }),
    );
  }

  const sent = week.status === "submitted";
  const reopening = sent && reopened && !week.locked;
  const editing = !week.locked && (!sent || reopened);
  const schedule = editing ? draft.schedule : week.intervals;
  const isExpired = (position: number) => !weeks[position].past && position < weeks.length - OPEN_WEEKS;
  const expired = isExpired(index);
  const range = weekRange(week.weekStart);
  const origin = originText(week, editing ? draft.option : null, isOwn);
  const deadline = deadlineText(week, expired);
  const dirty = editing && scheduleKey(schedule) !== scheduleKey(initialDraft(week).schedule);
  const status = dirty && week.status !== "none" ? "Cambios sin enviar" : statusLabel(week);
  // The consecutive weeks this actor can write, from the one on screen (RN-33).
  const ahead = weeks.slice(index, index + OPEN_WEEKS);
  const firstLocked = ahead.findIndex((other) => other.locked);
  const sendable = firstLocked < 0 ? ahead : ahead.slice(0, firstLocked);
  // The one after the current week, which is the first that is not past.
  const nextIndex = weeks.findIndex((other) => !other.past) + 1;
  const next = weeks[nextIndex];
  const reminder = isOwn && next && next !== week && next.status !== "submitted" ? next : undefined;
  const firstTurn = `para agregar ${isOwn ? "tu" : "el"} primer turno`;

  useEffect(() => {
    // «Editar semana» comes back once the week is read only again. Locked meanwhile, it does not come.
    if (!focusEdit.current) return;
    focusEdit.current = false;
    (editButton.current ?? weekTrigger.current)?.focus();
  });

  // Whatever was selected, offered to undo or said belongs to the content being left.
  function settle() {
    setBlock(null);
    setUndo(undefined);
    setUndone(false);
    setResult(undefined);
    calendar.current?.clearMessage();
  }

  function open(weekStart: string) {
    const target = weeks.find((other) => other.weekStart === weekStart);
    if (!target) return;
    setSelected(weekStart);
    setDraft(initialDraft(target));
    setReopened(false);
    setRepeat(false);
    settle();
  }

  function choose(weekStart: string) {
    if (weekStart === week.weekStart) return;
    if (dirty) return setRequested(weekStart);
    open(weekStart);
  }

  function reopen() {
    setDraft(initialDraft(week));
    setReopened(true);
    settle();
  }

  function stopEditing() {
    setReopened(false);
    settle();
    focusEdit.current = true;
  }

  // Every change made on the calendar can be undone until the next one (RN-17).
  function change(next: Schedule) {
    if (scheduleKey(next) === scheduleKey(schedule)) return;
    setUndo(draft);
    setDraft({ ...draft, schedule: next });
    // A copy of a day may replace the selected block; whoever moves it selects its new value afterwards.
    setBlock((current) => (current && next.some((other) => sameBlock(other, current)) ? current : null));
    setUndone(false);
    setResult(undefined);
  }

  // The grid announces its own edits; the editor and the copy dialog go through here.
  function changeOutside(next: Schedule) {
    calendar.current?.announce(next);
    change(next);
  }

  // A block stays selected when its editor closes, which is what lets a finger drag it (RN-30).
  function leaveBlock(left: Interval) {
    setBlock(left);
    calendar.current?.focusBlock(left);
  }

  function startFrom(option: Option) {
    const suggested = option === "manual" ? [] : (week[option]?.intervals ?? []);
    const changes = scheduleKey(suggested) !== scheduleKey(schedule);
    settle();
    setUndo(changes ? draft : undo);
    setDraft({ schedule: suggested, option });
  }

  function restore(previous: Draft) {
    setDraft(previous);
    settle();
    setUndone(true);
  }

  // Resolves once the weeks on screen are the saved ones; a rejection is for the caller.
  async function save(intent: "draft" | "submit", targets: WeekState[], intervals: Schedule): Promise<ActionResult> {
    const response = await saveWeeksAction({
      professionalId,
      intent,
      intervals,
      weeks: targets.map(({ weekStart, revision }) => ({ weekStart, revision })),
    });
    if (!response.ok) return response;

    // The server accepted it, so it parses: same order as the one stored.
    const saved = scheduleSchema.parse(intervals);
    setWeeks((current) => withSaved(current, weeks, targets, intent === "draft" ? "draft" : "submitted", saved));
    setDraft({ schedule: saved, option: null });
    setReopened(false);
    settle();
    return response;
  }

  function saveDraft() {
    setBlock(null);
    setUndone(false);
    setResult(undefined);
    startSave(async () => {
      try {
        const response = await save("draft", [week], schedule);
        setResult(response.ok ? { ok: true, message: "Borrador guardado." } : { ok: false, message: response.error });
      } catch {
        setResult({ ok: false, message: GENERIC_ERROR });
      }
    });
  }

  const openSend = () =>
    setSending({
      title: reopening ? "Enviar cambios" : "Enviar horario",
      weeks: repeat ? sendable : [week],
      schedule,
      sent: sent ? week.intervals : null,
      done: false,
    });

  async function confirmSend({ weeks: targets, schedule: intervals }: Sending) {
    const response = await save("submit", targets, intervals);
    if (response.ok) setSending((current) => current && { ...current, done: true });
    return response;
  }

  function closeSend() {
    // Cancelling keeps the scope, also after an error (RN-33).
    if (sending?.done) {
      setRepeat(false);
      focusEdit.current = true;
    }
    setSending(undefined);
  }

  const scope = sendable.length > 1 && (
    <ScopeToggle weeks={sendable} repeat={repeat} disabled={pending} onChange={setRepeat} />
  );
  // From 640px it keeps its room when empty: what is around does not move with the first change.
  const undoSlot = (
    <div className="flex min-h-11 shrink-0 items-center justify-end empty:max-sm:hidden sm:min-w-32">
      {undone && (
        <p ref={focusOnMount} tabIndex={-1} className="rounded-md px-1 text-sm outline-none focus-visible:ring-3">
          Cambio deshecho.
        </p>
      )}
      {undo && (
        <Button type="button" variant="outline" className="h-11" disabled={pending} onClick={() => restore(undo)}>
          Deshacer
        </Button>
      )}
    </div>
  );
  const sendButton = (
    <Button
      type="button"
      className="h-11 px-4 aria-disabled:opacity-50 max-sm:flex-1"
      aria-haspopup="dialog"
      disabled={pending}
      focusableWhenDisabled
      onClick={openSend}
    >
      {reopening ? "Enviar cambios" : "Enviar horario"}
    </Button>
  );

  return (
    // The parent lays these out: the week shares its row with the title and the professional.
    <>
      <div className="flex min-w-0 items-center gap-1 max-sm:w-full">
        <WeekArrow
          label="Ver la semana anterior"
          disabled={index === 0 || pending}
          onClick={() => choose(weeks[index - 1].weekStart)}
        >
          <ChevronLeft aria-hidden />
        </WeekArrow>
        <Select
          items={weeks.map((other) => ({ value: other.weekStart, label: weekRange(other.weekStart) }))}
          value={week.weekStart}
          disabled={pending}
          onValueChange={(value) => value && choose(value)}
        >
          <SelectTrigger
            ref={weekTrigger}
            aria-label="Semana"
            className="min-w-0 font-semibold tabular-nums data-[size=default]:h-11 max-sm:flex-1 sm:w-44"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" alignItemWithTrigger={false} className="min-w-72">
            {weeks.map((other, position) => {
              const label = `${statusLabel(other)}${isExpired(position) ? ", Plazo vencido" : ""}`;
              return (
                <SelectItem
                  key={other.weekStart}
                  value={other.weekStart}
                  className="min-h-11"
                  aria-label={`Semana del ${weekRange(other.weekStart)}, ${label}`}
                >
                  <span className="font-medium tabular-nums">{weekRange(other.weekStart)}</span>
                  <span className="text-muted-foreground">{label.replace(", ", " · ")}</span>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <WeekArrow
          label="Ver la semana siguiente"
          disabled={index === weeks.length - 1 || pending}
          onClick={() => choose(weeks[index + 1].weekStart)}
        >
          <ChevronRight aria-hidden />
        </WeekArrow>
        <OptionsMenu
          week={week}
          editing={editing}
          isOwn={isOwn}
          disabled={pending}
          fullDay={fullDay}
          onFullDay={setFullDay}
          onStart={startFrom}
          onSaveDraft={saveDraft}
        />
      </div>

      {/* The main action: in the header, and below 640px in a bar at the bottom. */}
      {!week.locked && !reopening && (
        <div
          className={cn("flex flex-wrap items-center gap-2 sm:ml-auto sm:justify-end", NARROW_BOTTOM_BAR, EDGE_TO_EDGE)}
        >
          {sent ? (
            <Button ref={editButton} type="button" className="h-11 px-4 max-sm:w-full" onClick={reopen}>
              Editar semana
            </Button>
          ) : (
            <>
              {scope}
              {undoSlot}
              {sendButton}
            </>
          )}
        </div>
      )}

      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <div className="flex gap-2">
          <Badge variant="secondary">{status}</Badge>
          {expired && <Badge variant="destructive">Plazo vencido</Badge>}
        </div>
        {deadline && <p>{deadline}</p>}
        {origin && <p>{origin}</p>}
      </div>

      {reminder && (
        <div className="flex w-full flex-wrap items-center justify-between gap-x-3 rounded-lg bg-warning-soft px-3 text-sm">
          <p className="py-1">
            {isExpired(nextIndex)
              ? `Falta enviar tu horario del ${weekRange(reminder.weekStart)}. El plazo venció. Pide a recepción que lo cargue.`
              : `Falta enviar tu horario del ${weekRange(reminder.weekStart)}. Vence el viernes ${deadlineDay(reminder.weekStart)} a las 18:00.`}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="h-11 font-semibold"
            disabled={pending}
            onClick={() => {
              // This notice goes away with its week on screen; the focus stays on the selector.
              weekTrigger.current?.focus();
              choose(reminder.weekStart);
            }}
          >
            Ver semana
          </Button>
        </div>
      )}

      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={result.ok ? "w-full text-sm" : "w-full text-sm text-destructive"}
        >
          {result.message}
        </p>
      )}

      <div className={cn("w-full min-w-0", CALENDAR_AREA)}>
        <WeekCalendar
          ref={calendar}
          weekStart={week.weekStart}
          schedule={schedule}
          selected={block}
          onChange={change}
          onSelect={setBlock}
          onOpen={(opened, options) => setEditor({ block: opened, focusStart: options?.focusEditor ?? false })}
          onCopyDay={(weekday) => setCopying({ weekday })}
          readOnly={!editing}
          disabled={pending}
          fullDay={fullDay}
          emptyHint={
            editing && week.status === "none"
              ? {
                  touch: `Toca un espacio ${firstTurn}`,
                  pointer: `Haz clic en un espacio o pulsa «Agregar» ${firstTurn}`,
                }
              : undefined
          }
        />
      </div>

      {reopening && (
        <div className={cn(BOTTOM_BAR, "flex w-full flex-col gap-2 sm:rounded-t-lg sm:border-x sm:px-3", EDGE_TO_EDGE)}>
          <div className="flex items-center justify-between gap-2">
            <p ref={focusOnMount} tabIndex={-1} className="rounded-md text-sm outline-none focus-visible:ring-3">
              {isOwn
                ? "Estás editando. Recepción sigue viendo lo que enviaste hasta que pulses «Enviar cambios»."
                : "Estás editando. Se sigue viendo lo enviado hasta que pulses «Enviar cambios»."}
            </p>
            {undoSlot}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {scope}
            <div className="flex gap-2 max-sm:w-full sm:ml-auto">
              <Button
                type="button"
                variant="outline"
                className="h-11 px-4"
                onClick={() => (dirty ? setDiscarding(true) : stopEditing())}
              >
                Cancelar
              </Button>
              {sendButton}
            </div>
          </div>
        </div>
      )}

      {editing && editor && (
        <BlockEditor
          schedule={schedule}
          block={editor.block}
          weekStart={week.weekStart}
          focusStart={editor.focusStart}
          onChange={(next, edited) => {
            changeOutside(next);
            setEditor(undefined);
            leaveBlock(edited);
          }}
          onRemove={(next) => {
            changeOutside(next);
            setEditor(undefined);
            setBlock(null);
            calendar.current?.focusAdd(editor.block.weekday);
          }}
          onCopy={() => {
            setEditor(undefined);
            setCopying({ block: editor.block });
          }}
          onClose={() => {
            setEditor(undefined);
            leaveBlock(editor.block);
          }}
        />
      )}

      {editing && copying && (
        <CopyDialog
          schedule={schedule}
          weekStart={week.weekStart}
          source={copying}
          onCopy={changeOutside}
          onClose={() => {
            setCopying(undefined);
            // The editor it was opened from is gone.
            if ("block" in copying) leaveBlock(copying.block);
          }}
        />
      )}

      {sending && (
        <SendDialog
          title={sending.title}
          weeks={sending.weeks}
          schedule={sending.schedule}
          sent={sending.sent}
          isOwn={isOwn}
          onConfirm={() => confirmSend(sending)}
          onClose={closeSend}
        />
      )}

      <AlertDialog open={discarding} onOpenChange={setDiscarding}>
        <AlertDialogContent finalFocus={() => editButton.current ?? true}>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Descartar los cambios?</AlertDialogTitle>
            <AlertDialogDescription>
              {`La semana del ${range} volverá a mostrar el horario enviado.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Seguir editando</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              className="h-11"
              onClick={() => {
                setDiscarding(false);
                stopEditing();
              }}
            >
              Descartar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
    </>
  );
}

function ProfessionalSelect({ professionals, value }: { professionals: Professional[]; value: string | null }) {
  const selectId = useId();
  const router = useRouter();
  const items = professionals.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <div className="flex min-w-0 items-center gap-2 max-sm:w-full">
      <Label htmlFor={selectId}>Profesional</Label>
      <Select
        items={items}
        value={value}
        onValueChange={(next) => next && router.replace(`/dashboard/availability?professional=${next}`)}
      >
        <SelectTrigger id={selectId} className="min-w-0 flex-1 data-[size=default]:h-11 sm:w-56 sm:flex-none">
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
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
      <h1 className="text-page-title">{professionals ? "Disponibilidad" : "Mi horario"}</h1>
      {professionals &&
        (professionals.length === 0 ? (
          <p className="w-full text-sm text-muted-foreground">No hay profesionales registrados.</p>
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
