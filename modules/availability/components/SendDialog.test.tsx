import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ActionResult, Schedule, WeekState } from "../types/availability.types";
import { addDays } from "../utils/weeks";
import { SendDialog, type SendDialogProps } from "./SendDialog";

const WEEK = "2027-01-11";
const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const SUCCESS = "Recepción ya ve este horario";
const block = (weekday: number, start: string, end: string) => ({ weekday, start, end });
const monday = block(1, "09:00", "10:00");
const tuesday = block(2, "09:00", "10:00");

const week = (index: number, over: Partial<WeekState> = {}): WeekState => ({
  weekStart: addDays(WEEK, index * 7),
  deadline: `${addDays(WEEK, index * 7 - 3)}T23:00:00.000Z`,
  status: "none",
  revision: 0,
  intervals: [],
  usual: null,
  previous: null,
  locked: false,
  submittedAt: null,
  past: false,
  ...over,
});

const submitted = (index: number, intervals: Schedule) =>
  week(index, { status: "submitted", revision: 1, intervals, submittedAt: "2027-01-02T21:05:00.000Z" });

afterEach(cleanup);

function setup(over: Partial<SendDialogProps> = {}) {
  const onConfirm = vi.fn<SendDialogProps["onConfirm"]>().mockResolvedValue({ ok: true });
  const onClose = vi.fn();
  const props: SendDialogProps = {
    title: "Enviar horario",
    weeks: [week(0)],
    schedule: [monday],
    sent: null,
    isOwn: true,
    onConfirm,
    onClose,
    ...over,
  };
  render(<SendDialog {...props} />);
  return { onConfirm, onClose };
}

// A send that stays pending until the test settles it.
function pending() {
  const { promise, resolve, reject } = Promise.withResolvers<ActionResult>();
  return {
    promise,
    resolve: (result: ActionResult) => act(async () => resolve(result)),
    reject: () => act(async () => reject(new Error("offline"))),
  };
}

const dialog = () => screen.getByRole("dialog");
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(async () => void fireEvent.click(button(name)));
const escape = () => fireEvent.keyDown(dialog(), { key: "Escape" });
const buttonNames = () => screen.getAllByRole("button").map((element) => element.textContent);
const isDisabled = (name: string) =>
  button(name).hasAttribute("disabled") || button(name).getAttribute("aria-disabled") === "true";
// The lines of the summary or of the changes, in order.
const lines = () =>
  [...dialog().querySelectorAll("li")].filter((item) => !item.querySelector("li")).map((item) => item.textContent);

describe("SendDialog: validate", () => {
  it("AC-109: writes nothing when it opens and only offers to confirm or cancel", () => {
    const { onConfirm, onClose } = setup({ title: "Enviar cambios", weeks: [week(0), week(1)] });

    expect(screen.getByRole("dialog", { name: "Enviar cambios" })).toBeTruthy();
    expect(buttonNames().toSorted()).toEqual(["Cancelar", "Confirmar"]);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("AC-109: names every week to send and the ones it replaces", () => {
    setup({ weeks: [submitted(0, [tuesday]), week(1), week(2, { status: "draft" }), submitted(3, [monday])] });

    expect(
      screen.getByText("Se enviará: 11 al 16 ene, 18 al 23 ene, 25 al 30 ene, 1 al 6 feb."),
    ).toBeTruthy();
    expect(screen.getByText("Se reemplazará el horario de: 11 al 16 ene, 25 al 30 ene.")).toBeTruthy();
    expect(screen.queryByText("Enviarás la semana sin horarios.")).toBeNull();
  });

  it("AC-109: announces no replacement when nothing stored differs", () => {
    setup({ weeks: [week(0), submitted(1, [monday])] });

    expect(screen.getByText("Se enviará: 11 al 16 ene, 18 al 23 ene.")).toBeTruthy();
    expect(screen.queryByText(/Se reemplazará/)).toBeNull();
  });

  it("AC-109: warns about an empty week, and the dialog is described by it", () => {
    setup({ schedule: [] });

    expect(screen.getByText("Enviarás la semana sin horarios.")).toBeTruthy();
    const description = document.getElementById(dialog().getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toContain("Se enviará: 11 al 16 ene.");
    expect(description?.textContent).toContain("Enviarás la semana sin horarios.");
  });

  it.each(["none", "draft"] as const)("AC-101: a week never sent (%s) shows Monday to Saturday, not changes", (status) => {
    setup({
      weeks: [week(0, { status, intervals: status === "draft" ? [tuesday] : [] })],
      schedule: [block(1, "09:00", "09:40"), block(1, "10:00", "10:40"), block(6, "15:00", "15:40")],
    });

    expect(screen.getByText("Tu semana del 11 al 16 ene")).toBeTruthy();
    expect(lines()).toEqual([
      "Lun 11 ene: 09:00 a 09:40, 10:00 a 10:40",
      "Mar 12 ene: Sin horario",
      "Mié 13 ene: Sin horario",
      "Jue 14 ene: Sin horario",
      "Vie 15 ene: Sin horario",
      "Sáb 16 ene: 15:00 a 15:40",
    ]);
    expect(screen.queryByText(/Agregado|Quitado|Modificado|Cambios del/)).toBeNull();
  });

  it("AC-101: names the week of another professional without «Tu»", () => {
    setup({ isOwn: false });

    expect(screen.getByText("Semana del 11 al 16 ene")).toBeTruthy();
  });

  it("AC-101: a week already sent shows only its changes, each under its day", () => {
    const sent = [block(1, "09:00", "10:00"), block(2, "09:00", "10:00"), block(3, "09:00", "10:00")];
    setup({
      weeks: [submitted(0, sent)],
      sent,
      schedule: [block(1, "09:00", "11:00"), block(3, "09:00", "10:00"), block(3, "15:00", "15:40")],
    });

    expect(screen.getByText("Cambios del 11 al 16 ene")).toBeTruthy();
    expect(lines()).toEqual([
      "Modificado: 09:00 a 10:00 pasa a 09:00 a 11:00",
      "Quitado: 09:00 a 10:00",
      "Agregado: 15:00 a 15:40",
    ]);
    expect(screen.getByText("Quitado: 09:00 a 10:00").parentElement?.parentElement?.textContent).toContain(
      "Mar 12 ene",
    );
    expect(screen.queryByText(/Sin horario|Jue 14 ene/)).toBeNull();
  });

  it("AC-101: a week sent empty shows changes, not the summary", () => {
    setup({ weeks: [submitted(0, [])], sent: [] });

    expect(lines()).toEqual(["Agregado: 09:00 a 10:00"]);
  });

  it("AC-101: says so when a sent week has no changes", () => {
    setup({ weeks: [submitted(0, [monday])], sent: [monday] });

    expect(screen.getByText("Sin cambios en el horario de esta semana.")).toBeTruthy();
    expect(lines()).toEqual([]);
  });

  it("AC-12: a stored Sunday is not listed, nor counted as a replacement", () => {
    const sunday = block(7, "09:00", "10:00");
    setup({ weeks: [week(0), submitted(1, [monday, sunday])], schedule: [monday, sunday] });

    expect(lines()).toHaveLength(6);
    expect(screen.queryByText(/Dom |Se reemplazará/)).toBeNull();
  });

  it("AC-12: a stored Sunday is not a change of a sent week", () => {
    const sunday = block(7, "09:00", "10:00");
    setup({ weeks: [submitted(0, [monday, sunday])], sent: [monday, sunday], schedule: [monday] });

    expect(screen.getByText("Sin cambios en el horario de esta semana.")).toBeTruthy();
    expect(screen.queryByText(/Dom |Se reemplazará/)).toBeNull();
  });

  it("AC-12: a week with only a Sunday is sent without hours", () => {
    setup({ schedule: [block(7, "09:00", "10:00")] });

    expect(screen.getByText("Enviarás la semana sin horarios.")).toBeTruthy();
  });

  it.each([
    ["«Cancelar»", () => press("Cancelar")],
    ["Escape", async () => void escape()],
  ])("AC-109: %s closes without sending", async (_, leave) => {
    const { onConfirm, onClose } = setup();

    await leave();

    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("SendDialog: send", () => {
  it("AC-102: sends once and cannot be closed meanwhile", async () => {
    const send = pending();
    const onConfirm = vi.fn(() => send.promise);
    const { onClose } = setup({ onConfirm });

    // Both land before React renders again.
    await act(async () => {
      button("Confirmar").click();
      button("Confirmar").click();
    });
    expect(screen.getByRole("status").textContent).toBe("Enviando…");
    expect(isDisabled("Confirmar")).toBe(true);
    expect(isDisabled("Cancelar")).toBe(true);

    await press("Confirmar");
    await press("Cancelar");
    escape();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByText(SUCCESS)).toBeNull();

    await send.resolve({ ok: true });
    expect(screen.getByText(SUCCESS)).toBeTruthy();
  });

  it("AC-102: shows the result with its weeks until it is closed", async () => {
    const { onClose } = setup({ weeks: [week(0), week(1)] });

    await press("Confirmar");

    const status = screen.getByRole("status");
    expect(status.textContent).toContain(SUCCESS);
    expect(status.textContent).toContain("Horario enviado para 11 al 16 ene, 18 al 23 ene.");
    expect(buttonNames()).toEqual(["Cerrar"]);
    expect(document.activeElement).toBe(button("Cerrar"));
    expect(screen.queryByText(/Se enviará|Tu semana/)).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    await press("Cerrar");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("AC-103: shows the error of the action, keeps everything and sends again", async () => {
    const error = "Este horario cambió. Recarga la página.";
    const onConfirm = vi.fn<SendDialogProps["onConfirm"]>();
    onConfirm.mockResolvedValueOnce({ ok: false, error }).mockResolvedValueOnce({ ok: true });
    const { onClose } = setup({ onConfirm });

    await press("Confirmar");
    expect(screen.getByRole("alert").textContent).toBe(error);
    expect(screen.queryByText(SUCCESS)).toBeNull();
    expect(screen.getByText("Lun 11 ene: 09:00 a 10:00")).toBeTruthy();
    expect(isDisabled("Confirmar")).toBe(false);
    expect(isDisabled("Cancelar")).toBe(false);
    expect(onClose).not.toHaveBeenCalled();

    await press("Confirmar");
    expect(onConfirm).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText(SUCCESS)).toBeTruthy();
  });

  it("AC-103: a rejected send shows the generic error, keeps the focus and can be cancelled", async () => {
    const send = pending();
    const { onClose } = setup({ onConfirm: () => send.promise });

    // The dialog takes the focus first, and no button does: a repeated Enter must not send.
    await waitFor(() => expect(document.activeElement).toBe(dialog()));
    button("Confirmar").focus();
    await press("Confirmar");
    await send.reject();

    expect(screen.getByRole("alert").textContent).toBe(GENERIC_ERROR);
    expect(screen.getByRole("status").textContent).toBe("");
    expect(document.activeElement).toBe(button("Confirmar"));
    expect(screen.getByText("Lun 11 ene: 09:00 a 10:00")).toBeTruthy();

    await press("Cancelar");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("AC-103: the error goes away while it sends again", async () => {
    const send = pending();
    const onConfirm = vi.fn<SendDialogProps["onConfirm"]>();
    onConfirm.mockResolvedValueOnce({ ok: false, error: "Falló." }).mockReturnValueOnce(send.promise);
    setup({ onConfirm });

    await press("Confirmar");
    await press("Confirmar");

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Enviando…");
  });
});
