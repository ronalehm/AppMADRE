import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { saveTemplatesAction } from "../actions/availability.actions";
import { saveTemplatesSchema } from "../schemas/availability.schema";
import type { Schedule, TemplateSet } from "../types/availability.types";
import { TemplateEditor } from "./TemplateEditor";

vi.mock("../actions/availability.actions", () => ({ saveTemplatesAction: vi.fn() }));

const save = vi.mocked(saveTemplatesAction);

const PROFESSIONAL = "3f0e8a52-6c1d-4b8e-9a3f-1d2c3b4a5e6f";
const FIRST = "a1b2c3d4-1111-4222-8333-444455556666";
const SECOND = "b1b2c3d4-1111-4222-8333-444455556666";
const turn = (weekday: number, start = "09:00", end = "13:00") => ({ weekday, start, end });
const SET: TemplateSet = {
  revision: 3,
  principalId: FIRST,
  templates: [
    { id: FIRST, name: "Lu", intervals: [turn(1)] },
    { id: SECOND, name: "Tardes", intervals: [turn(2, "15:00", "19:00")] },
  ],
};

beforeEach(() => save.mockResolvedValue({ ok: true }));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function setup(templateSet: TemplateSet | null = null, suggestion: Schedule | null = null) {
  return render(<TemplateEditor professionalId={PROFESSIONAL} templateSet={templateSet} suggestion={suggestion} />);
}

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const valueOf = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value;
const alertText = () => screen.getByRole("alert").textContent;

async function sent() {
  press("Listo");
  await waitFor(() => expect(save).toHaveBeenCalledOnce());
  await screen.findByText("Plantilla guardada.");
  const input = save.mock.calls[0][0];
  expect(saveTemplatesSchema.safeParse(input).success).toBe(true);
  return saveTemplatesSchema.parse(input);
}

describe("TemplateEditor", () => {
  it("saves a first template named after its days, as principal (AC-01)", async () => {
    setup();

    for (const day of ["lunes", "miércoles", "viernes"]) press(`Agregar turno el ${day}`);
    expect(valueOf("Nombre")).toBe("Lu-Mi-Vi");
    const input = await sent();

    expect(input).toMatchObject({ professionalId: PROFESSIONAL, revision: 0 });
    expect(input.templates).toHaveLength(1);
    expect(input.templates[0]).toMatchObject({
      name: "Lu-Mi-Vi",
      intervals: [1, 3, 5].map((weekday) => turn(weekday, "10:00", "10:40")),
    });
    expect(input.principalId).toBe(input.templates[0].id);
  });

  it("shows a stored set as it was saved (AC-01)", () => {
    setup(SET);

    expect(valueOf("Nombre")).toBe("Lu");
    expect(valueOf("Inicio del turno 1 del lunes")).toBe("09:00");
    expect(valueOf("Fin del turno 1 del lunes")).toBe("13:00");
  });

  it("keeps a typed name, and proposes one again when it is cleared", () => {
    setup();
    press("Agregar turno el lunes");

    type("Nombre", "Mañanas");
    press("Agregar turno el sábado");
    expect(valueOf("Nombre")).toBe("Mañanas");

    type("Nombre", "");
    fireEvent.blur(screen.getByLabelText("Nombre"));
    expect(valueOf("Nombre")).toBe("Lu-Sá");
  });

  it("saves the proposed name when the name is cleared and Enter is pressed", async () => {
    setup();
    press("Agregar turno el lunes");
    type("Nombre", " ");

    // Enter submits the form without leaving the field.
    fireEvent.submit(screen.getByLabelText("Nombre").closest("form")!);
    await screen.findByText("Plantilla guardada.");

    expect(save.mock.calls[0][0]).toMatchObject({ templates: [{ name: "Lu" }] });
    expect(saveTemplatesSchema.safeParse(save.mock.calls[0][0]).success).toBe(true);
    expect(valueOf("Nombre")).toBe("Lu");
  });

  it.each([
    ["a stored set", SET, null],
    ["a suggestion", null, [turn(2)]],
  ])("hydrates %s as the server rendered it", async (_, templateSet, suggestion) => {
    const element = (
      <TemplateEditor professionalId={PROFESSIONAL} templateSet={templateSet} suggestion={suggestion} />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(element);
    document.body.append(container);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const recoverable = vi.fn();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

    const root = await act(async () => hydrateRoot(container, element, { onRecoverableError: recoverable }));

    const reported = [...errors.mock.calls, ...recoverable.mock.calls];
    errors.mockRestore();
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();

    expect(reported).toEqual([]);
  });

  it("adds turns after the last one and removes them", async () => {
    setup();

    press("Agregar turno el lunes");
    press("Agregar turno el lunes");
    expect(valueOf("Inicio del turno 2 del lunes")).toBe("10:40");
    press("Quitar el turno de 10:00 a 10:40 del lunes");

    expect((await sent()).templates[0].intervals).toEqual([turn(1, "10:40", "11:20")]);
  });

  it("leaves exactly one principal (AC-02)", async () => {
    setup(SET);
    expect(screen.queryByRole("button", { name: "Usar como principal" })).toBeNull();

    press("Tardes");
    press("Usar como principal");
    expect(screen.getByRole("button", { name: "Tardes (principal)" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lu" })).toBeTruthy();

    const input = await sent();
    expect(input.principalId).toBe(SECOND);
    expect(input.revision).toBe(3);
    expect(input.templates.map(({ name }) => name)).toEqual(["Lu", "Tardes"]);
  });

  it("copies a day to other days from Monday to Saturday (AC-02)", async () => {
    setup();
    press("Agregar turno el lunes");

    press("Copiar el lunes");
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByRole("button", { name: "Domingo" })).toBeNull();
    fireEvent.click(dialog.getByRole("button", { name: "Lunes a sábado" }));
    fireEvent.click(dialog.getByRole("button", { name: "Copiar" }));

    expect((await sent()).templates[0].intervals).toEqual(
      [1, 2, 3, 4, 5, 6].map((weekday) => turn(weekday, "10:00", "10:40")),
    );
  });

  it("does not open the copy while a turn is wrong", () => {
    setup();
    press("Agregar turno el lunes");
    type("Fin del turno 1 del lunes", "08:00");

    press("Copiar el lunes");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(alertText()).toBe("Lunes: la hora de fin debe ser posterior a la de inicio.");
  });

  it("adds a second template and can take it away again", async () => {
    setup(SET);

    press("Nueva plantilla");
    expect(screen.queryByLabelText("Inicio del turno 1 del lunes")).toBeNull();
    press("Quitar plantilla");

    expect((await sent()).templates.map(({ id }) => id)).toEqual([FIRST, SECOND]);
  });

  it("does not repeat a proposed name", async () => {
    setup(SET);

    press("Nueva plantilla");
    press("Agregar turno el lunes");

    expect(valueOf("Nombre")).toBe("Lu 2");
    expect((await sent()).templates[2].name).toBe("Lu 2");
  });

  it("offers no more than 10 templates", () => {
    setup();
    for (let count = 1; count < 10; count++) press("Nueva plantilla");

    expect(screen.queryByRole("button", { name: "Nueva plantilla" })).toBeNull();
  });

  it.each([
    ["no turns", () => {}, "Agrega al menos un turno."],
    [
      "an empty hour",
      () => {
        press("Agregar turno el martes");
        type("Fin del turno 1 del martes", "");
      },
      "Martes: completa la hora de inicio y de fin.",
    ],
    [
      "overlapping turns",
      () => {
        press("Agregar turno el lunes");
        press("Agregar turno el lunes");
        type("Inicio del turno 2 del lunes", "10:20");
      },
      "Lunes: hay turnos que se superponen.",
    ],
  ])("does not send %s", (_, fill, message) => {
    setup();
    fill();

    press("Listo");

    expect(alertText()).toBe(message);
    expect(save).not.toHaveBeenCalled();
  });

  it("does not send two templates with the same name", () => {
    setup(SET);
    type("Nombre", "Tardes");

    press("Listo");

    expect(alertText()).toBe("Hay plantillas con el mismo nombre.");
    expect(save).not.toHaveBeenCalled();
  });

  it("loads a labelled suggestion, without Sunday and without saving it", () => {
    setup(null, [turn(2), turn(7)]);

    expect(screen.getByText(/Sugerencia a partir de turnos anteriores/)).toBeTruthy();
    expect(valueOf("Nombre")).toBe("Ma");
    expect(valueOf("Inicio del turno 1 del martes")).toBe("09:00");
    expect(save).not.toHaveBeenCalled();
  });

  it("does not label a stored set as a suggestion", () => {
    setup(SET, [turn(2)]);

    expect(screen.queryByText(/Sugerencia/)).toBeNull();
  });

  it("says why the server did not save and keeps what was typed", async () => {
    save.mockResolvedValue({ ok: false, error: "El horario cambió mientras tanto. Recarga la página." });
    setup(SET);
    type("Nombre", "Mañanas");

    press("Listo");

    await waitFor(() => expect(alertText()).toBe("El horario cambió mientras tanto. Recarga la página."));
    expect(valueOf("Nombre")).toBe("Mañanas");
    expect(screen.queryByText("Plantilla guardada.")).toBeNull();
  });

  it("says that it could not save when the call fails", async () => {
    save.mockRejectedValue(new Error("offline"));
    setup(SET);

    press("Listo");

    await waitFor(() => expect(alertText()).toBe("No se pudo completar la acción. Inténtalo de nuevo."));
  });

  it("shows the new reading of the server", () => {
    const view = setup(SET);
    type("Nombre", "Mañanas");

    view.rerender(
      <TemplateEditor
        professionalId={PROFESSIONAL}
        suggestion={null}
        templateSet={{ ...SET, revision: 4, templates: [{ ...SET.templates[0], name: "Otra" }] }}
      />,
    );

    expect(valueOf("Nombre")).toBe("Otra");
  });

  it("never says that the template confirms weeks (AC-08)", () => {
    setup(null, [turn(2)]);

    expect(document.body.textContent).not.toMatch(/confirm/i);
  });
});
