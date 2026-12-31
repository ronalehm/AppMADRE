"use client";

import { Copy, Plus, Star, Trash2, X } from "lucide-react";
import { useId, useState, useTransition, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { saveTemplatesAction } from "../actions/availability.actions";
import { saveTemplatesSchema } from "../schemas/availability.schema";
import type { Interval, Schedule, TemplateSet } from "../types/availability.types";
import { addDefaultBlock, WEEKDAYS } from "../utils/calendar";
import { CopyDialog } from "./CopyDialog";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const MAX_TEMPLATES = 10;
const WORKDAYS = [1, 2, 3, 4, 5, 6];
// The id of the template that a professional without any starts with. It only has to be unique in their set.
const FIRST_DRAFT_ID = "00000000-0000-4000-8000-000000000001";

// `key` keeps a row in place while its hours change.
type Turn = Interval & { key: string };
// `name` is null while it is proposed from the days of the turns (RN-01).
type Draft = { id: string; name: string | null; turns: Turn[] };
type State = { templates: Draft[]; principalId: string; selectedId: string };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// A version 4 UUID. `crypto.randomUUID` does not exist on a phone that opens the app over plain HTTP.
function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// What is on screen from the start has the same keys and ids on the server and in the browser, or the page does not
// hydrate: random ones are only for what the user adds.
const toTurns = (intervals: Schedule, keyOf: (position: number) => string = newId): Turn[] =>
  intervals.map((interval, position) => ({ ...interval, key: keyOf(position) }));
const toInterval = ({ weekday, start, end }: Turn): Interval => ({ weekday, start, end });
const emptyDraft = (id: string): Draft => ({ id, name: null, turns: [] });

const byStart = (a: Interval, b: Interval) => a.start.localeCompare(b.start);
const ofDay = (turns: Turn[], weekday: number) => turns.filter((turn) => turn.weekday === weekday);

// «Lu-Mi-Vi», with a number when another template already has it.
function proposeName(turns: Turn[], taken: string[]) {
  const base = WORKDAYS.filter((weekday) => ofDay(turns, weekday).length > 0)
    .map((weekday) => capitalize(WEEKDAYS[weekday - 1].slice(0, 2)))
    .join("-");
  let name = base;
  for (let next = 2; name && taken.includes(name); next++) name = `${base} ${next}`;
  return name;
}

// The name each template shows and is saved with. Typed names go first.
function resolveNames(templates: Draft[]) {
  const taken = templates.flatMap(({ name }) => (name === null ? [] : [name.trim()]));
  return templates.map(({ name, turns }) => {
    if (name !== null) return name;
    const proposed = proposeName(turns, taken);
    taken.push(proposed);
    return proposed;
  });
}

// What is wrong with the turns of a template, by day from Monday; null when they can be saved.
function turnsError(turns: Turn[]) {
  for (const weekday of WORKDAYS) {
    const day = ofDay(turns, weekday).toSorted(byStart);
    const says = (message: string) => `${capitalize(WEEKDAYS[weekday - 1])}: ${message}`;
    if (day.some(({ start, end }) => !start || !end)) return says("completa la hora de inicio y de fin.");
    if (day.some(({ start, end }) => end <= start)) return says("la hora de fin debe ser posterior a la de inicio.");
    if (day.some((turn, index) => index > 0 && turn.start < day[index - 1].end)) {
      return says("hay turnos que se superponen.");
    }
  }
  return null;
}

// The stored set, else the suggestion (RN-02), else one empty template.
function initialState(templateSet: TemplateSet | null, suggestion: Schedule | null, selected?: string): State {
  if (!templateSet) {
    const turns = toTurns(suggestion?.filter(({ weekday }) => weekday <= 6) ?? [], (position) => `0-${position}`);
    const first = { ...emptyDraft(FIRST_DRAFT_ID), turns };
    return { templates: [first], principalId: first.id, selectedId: first.id };
  }
  const templates = templateSet.templates.map(({ id, name, intervals }, index) => {
    const turns = toTurns(intervals, (position) => `${index}-${position}`);
    // A name that is the proposed one keeps following the days.
    return { id, turns, name: name === proposeName(turns, []) ? null : name };
  });
  const selectedId = templates.some(({ id }) => id === selected) ? selected! : templateSet.principalId;
  return { templates, principalId: templateSet.principalId, selectedId };
}

export type TemplateEditorProps = {
  professionalId: string;
  /** The stored templates; null when there are none yet. */
  templateSet: TemplateSet | null;
  /** Turns to start the first template with. Nothing is saved without «Listo». */
  suggestion: Schedule | null;
};

/** The templates of a professional: a list of turns by day, from Monday to Saturday, without dragging (RN-01). */
export function TemplateEditor(props: TemplateEditorProps) {
  // Nothing typed for a professional stays for the next one.
  return <Editor key={props.professionalId} {...props} />;
}

function Editor({ professionalId, templateSet, suggestion }: TemplateEditorProps) {
  const id = useId();
  const revision = templateSet?.revision ?? 0;
  const [synced, setSynced] = useState(revision);
  const [state, setState] = useState(() => initialState(templateSet, suggestion));
  const [copying, setCopying] = useState<number>();
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const [pending, startSave] = useTransition();

  // Saving revalidates the page: a new revision of the server replaces what is on screen.
  if (revision !== synced) {
    setSynced(revision);
    setState(initialState(templateSet, suggestion, state.selectedId));
  }

  const { templates, principalId, selectedId } = state;
  const names = resolveNames(templates);
  const index = Math.max(
    templates.findIndex((template) => template.id === selectedId),
    0,
  );
  const selected = templates[index];
  const isPrincipal = selected.id === principalId;
  const suggested = !templateSet && !!suggestion?.some(({ weekday }) => weekday <= 6);
  const addId = (weekday: number) => `${id}-add-${weekday}`;

  function edit(changes: Partial<State>) {
    setState({ ...state, ...changes });
    setResult(undefined);
  }

  function editSelected(changes: Partial<Draft>) {
    edit({ templates: templates.map((template) => (template === selected ? { ...template, ...changes } : template)) });
  }

  const editTurn = (key: string, changes: Partial<Interval>) =>
    editSelected({ turns: selected.turns.map((turn) => (turn.key === key ? { ...turn, ...changes } : turn)) });

  // The new turn goes after the latest of the day; null when nothing fits.
  function nextTurn(weekday: number): Interval | null {
    const latest = ofDay(selected.turns, weekday)
      .filter(({ start, end }) => start && end > start)
      .toSorted((a, b) => a.end.localeCompare(b.end))
      .at(-1);
    const before = latest ? [toInterval(latest)] : [];
    return addDefaultBlock(before, weekday)?.find((block) => block.start !== latest?.start) ?? null;
  }

  function addTemplate() {
    const next = emptyDraft(newId());
    edit({ templates: [...templates, next], selectedId: next.id });
  }

  function removeTemplate() {
    edit({ templates: templates.filter((template) => template !== selected), selectedId: principalId });
  }

  function startCopy(weekday: number) {
    // A copy is only built over hours that are right.
    const message = turnsError(selected.turns);
    if (message) return setResult({ ok: false, message });
    setResult(undefined);
    setCopying(weekday);
  }

  function save(event: FormEvent) {
    event.preventDefault();
    // Enter sends without leaving the name field: a name left empty is proposed again here too.
    const named = templates.map((template) =>
      template.name?.trim() === "" ? { ...template, name: null } : template,
    );
    const namesToSave = resolveNames(named);
    setState({ ...state, templates: named });
    const fail = (message: string, templateId = selected.id) => {
      setState({ ...state, templates: named, selectedId: templateId });
      setResult({ ok: false, message });
    };

    for (const { id: templateId, turns } of templates) {
      const message = turns.length === 0 ? "Agrega al menos un turno." : turnsError(turns);
      if (message) return fail(message, templateId);
    }
    const trimmed = namesToSave.map((name) => name.trim());
    const repeated = trimmed.find((name, position) => trimmed.indexOf(name) !== position);
    if (repeated) return fail("Hay plantillas con el mismo nombre.");

    const input = {
      professionalId,
      revision,
      principalId,
      templates: templates.map((template, position) => ({
        id: template.id,
        name: namesToSave[position],
        intervals: template.turns.map(toInterval),
      })),
    };
    const parsed = saveTemplatesSchema.safeParse(input);
    if (!parsed.success) return fail(GENERIC_ERROR);

    setResult(undefined);
    startSave(async () => {
      try {
        const response = await saveTemplatesAction(parsed.data);
        setResult(
          response.ok ? { ok: true, message: "Plantilla guardada." } : { ok: false, message: response.error },
        );
      } catch {
        setResult({ ok: false, message: GENERIC_ERROR });
      }
    });
  }

  return (
    <form noValidate onSubmit={save} className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold text-balance">Plantilla de horario</h1>
        <p className="text-sm text-muted-foreground">Turnos de lunes a sábado.</p>
      </header>

      {suggested && (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm">
          Sugerencia a partir de turnos anteriores. Nada se guarda hasta que pulses «Listo».
        </p>
      )}

      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
        {templates.length > 1 && (
          <ToggleGroup
            aria-label="Plantillas"
            variant="outline"
            className="w-full flex-wrap"
            value={[selected.id]}
            // Pressing the chosen one again does not leave the group without a choice.
            onValueChange={([value]) => value && edit({ selectedId: value })}
          >
            {templates.map((template, position) => (
              <ToggleGroupItem
                key={template.id}
                value={template.id}
                aria-label={template.id === principalId ? `${names[position] || "Sin nombre"} (principal)` : undefined}
                className="h-11 max-w-full aria-pressed:border-primary aria-pressed:font-semibold"
              >
                {template.id === principalId && <Star aria-hidden className="fill-current" />}
                <span className="truncate">{names[position] || "Sin nombre"}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}

        <div className="flex flex-col gap-1">
          <Label htmlFor={`${id}-name`}>Nombre</Label>
          <Input
            id={`${id}-name`}
            maxLength={30}
            className="h-11 text-base md:text-base"
            placeholder="Se completa con los días"
            value={names[index]}
            onChange={(event) => editSelected({ name: event.target.value })}
            onBlur={() => selected.name?.trim() === "" && editSelected({ name: null })}
          />
        </div>

        {templates.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {isPrincipal ? (
              <p className="flex min-h-11 items-center gap-1.5 text-sm font-medium">
                <Star aria-hidden className="size-4 fill-current" />
                Plantilla principal
              </p>
            ) : (
              <>
                <Button type="button" variant="outline" className="h-11" onClick={() => edit({ principalId: selected.id })}>
                  <Star aria-hidden />
                  Usar como principal
                </Button>
                <Button type="button" variant="ghost" className="h-11" onClick={removeTemplate}>
                  <Trash2 aria-hidden />
                  Quitar plantilla
                </Button>
              </>
            )}
          </div>
        )}

        <ul className="divide-y border-y">
          {WORKDAYS.map((weekday) => {
            const day = WEEKDAYS[weekday - 1];
            const turns = ofDay(selected.turns, weekday);
            const added = nextTurn(weekday);

            return (
              <li key={weekday} className="flex flex-col gap-2 py-2">
                <div className="flex items-center gap-1">
                  <h2 className="mr-auto font-medium">{capitalize(day)}</h2>
                  {turns.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-11"
                      aria-label={`Copiar el ${day}`}
                      onClick={() => startCopy(weekday)}
                    >
                      <Copy aria-hidden />
                      Copiar
                    </Button>
                  )}
                  <Button
                    id={addId(weekday)}
                    type="button"
                    variant="outline"
                    className="h-11"
                    aria-label={`Agregar turno el ${day}`}
                    disabled={!added}
                    onClick={() => added && editSelected({ turns: [...selected.turns, ...toTurns([added])] })}
                  >
                    <Plus aria-hidden />
                    Turno
                  </Button>
                </div>

                {turns.map((turn, position) => (
                  <div key={turn.key} className="flex items-end gap-2">
                    {(["start", "end"] as const).map((bound) => {
                      const text = bound === "start" ? "Inicio" : "Fin";
                      return (
                        <div key={bound} className="flex min-w-0 flex-1 flex-col gap-1">
                          <Label htmlFor={`${id}-${turn.key}-${bound}`} className="text-muted-foreground">
                            {text}
                          </Label>
                          <Input
                            id={`${id}-${turn.key}-${bound}`}
                            type="time"
                            aria-label={`${text} del turno ${position + 1} del ${day}`}
                            // 16px at every width: with less, a phone zooms in on focus.
                            className="h-11 text-base tabular-nums md:text-base"
                            value={turn[bound]}
                            onChange={(event) => editTurn(turn.key, { [bound]: event.target.value })}
                          />
                        </div>
                      );
                    })}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={
                        turn.start && turn.end
                          ? `Quitar el turno de ${turn.start} a ${turn.end} del ${day}`
                          : `Quitar el turno ${position + 1} del ${day}`
                      }
                      onClick={() => {
                        editSelected({ turns: selected.turns.filter((other) => other.key !== turn.key) });
                        // The button goes away with its turn.
                        document.getElementById(addId(weekday))?.focus();
                      }}
                    >
                      <X aria-hidden />
                    </Button>
                  </div>
                ))}
              </li>
            );
          })}
        </ul>

        {templates.length < MAX_TEMPLATES && (
          <Button type="button" variant="ghost" className="h-11 self-start" onClick={addTemplate}>
            <Plus aria-hidden />
            Nueva plantilla
          </Button>
        )}
      </fieldset>

      <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t bg-background pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:items-end">
        {result && (
          <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm" : "text-sm text-destructive"}>
            {result.message}
          </p>
        )}
        <Button type="submit" className="h-11 w-full sm:w-40" disabled={pending}>
          {pending ? "Guardando…" : "Listo"}
        </Button>
      </div>

      {copying !== undefined && (
        <CopyDialog
          schedule={selected.turns.map(toInterval)}
          source={{ weekday: copying }}
          onCopy={(next) => editSelected({ turns: toTurns(next) })}
          onClose={() => setCopying(undefined)}
        />
      )}
    </form>
  );
}
