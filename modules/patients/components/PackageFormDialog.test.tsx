import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn() }));

vi.mock("../actions/patients.actions", () => ({
  createPackageAction: mocks.create,
  updatePackageAction: mocks.update,
}));

import type { SchedulePackage } from "../types/patients.types";
import { PackageFormDialog } from "./PackageFormDialog";

const PAYMENT = "Pago verificado en recepción";

const existing: SchedulePackage = {
  id: "pkg-1",
  imported: true,
  billing: "package",
  totalSessions: 8,
  frequencyPerWeek: 2,
  version: "a".repeat(32),
  sessions: [],
};

const onOpenChange = vi.fn();
const onSaved = vi.fn();

const dialog = (schedulePackage?: SchedulePackage) => (
  <PackageFormDialog
    open
    onOpenChange={onOpenChange}
    patientId="patient-1"
    schedulePackage={schedulePackage}
    onSaved={onSaved}
  />
);
const open = (schedulePackage?: SchedulePackage) => render(dialog(schedulePackage));

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const payment = () => screen.queryByRole("switch", { name: PAYMENT });
const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

async function chooseBilling(name: string) {
  fireEvent.click(screen.getByRole("combobox", { name: "Modalidad" }));
  await flush();
  const option = screen.getByRole("option", { name });
  fireEvent.pointerDown(option, { pointerType: "mouse" });
  fireEvent.click(option);
  await flush();
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockResolvedValue({ ok: true });
  mocks.update.mockResolvedValue({ ok: true });
});

afterEach(cleanup);

describe("new package", () => {
  it("AC-36: creates it with the payment confirmed, reports it and closes", async () => {
    open();
    expect(screen.getByRole("heading", { name: "Nuevo paquete" })).toBeTruthy();
    type("Total de sesiones", "8");
    type("Frecuencia semanal (opcional)", "2");
    fireEvent.click(payment()!);

    press("Guardar");

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(mocks.create).toHaveBeenCalledWith({
      patientId: "patient-1",
      billing: "package",
      totalSessions: 8,
      frequencyPerWeek: 2,
      paymentVerified: true,
    });
  });

  it("AC-37: a package billed per session has no total and sends null", async () => {
    open();
    type("Total de sesiones", "8");

    await chooseBilling("Por sesión");

    expect(screen.queryByLabelText("Total de sesiones")).toBeNull();
    press("Guardar");
    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.create).toHaveBeenCalledWith({
      patientId: "patient-1",
      billing: "per_session",
      totalSessions: null,
      frequencyPerWeek: null,
      paymentVerified: false,
    });
  });

  it.each(["abc", "1.5", "1e2"])("AC-37: never turns the text %j into an empty or other number", async (text) => {
    open();
    type("Total de sesiones", text);
    type("Frecuencia semanal (opcional)", text);

    press("Guardar");

    await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(1));
    expect(mocks.create.mock.calls[0][0]).toMatchObject({ totalSessions: NaN, frequencyPerWeek: NaN });
  });

  it("AC-37: shows each field error next to its field and stays open", async () => {
    mocks.create.mockResolvedValue({
      ok: false,
      error: "No se pudo completar la acción. Inténtalo de nuevo.",
      fieldErrors: {
        totalSessions: "Escribe el total de sesiones.",
        frequencyPerWeek: "La frecuencia semanal debe ser un número entero de 1 a 99.",
      },
    });
    open();

    press("Guardar");

    expect(await screen.findByText("Escribe el total de sesiones.")).toBeTruthy();
    expect(screen.getByText("La frecuencia semanal debe ser un número entero de 1 a 99.")).toBeTruthy();
    expect(field("Total de sesiones").getAttribute("aria-invalid")).toBe("true");
    expect(field("Frecuencia semanal (opcional)").getAttribute("aria-invalid")).toBe("true");
    expect(screen.queryByText("No se pudo completar la acción. Inténtalo de nuevo.")).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("AC-38: shows the payment rejection next to the confirmation", async () => {
    mocks.create.mockResolvedValue({
      ok: false,
      reason: "paymentRequired",
      error: "Confirma que el pago fue verificado en recepción.",
    });
    open();
    type("Total de sesiones", "8");

    press("Guardar");

    expect((await screen.findByRole("alert")).textContent).toBe("Confirma que el pago fue verificado en recepción.");
    expect(payment()!.getAttribute("aria-invalid")).toBe("true");
    expect(onSaved).not.toHaveBeenCalled();
  });
});

describe("editing", () => {
  it("AC-39: starts from the current values and asks for no payment", () => {
    open(existing);

    expect(screen.getByRole("heading", { name: "Editar paquete" })).toBeTruthy();
    expect(field("Total de sesiones").value).toBe("8");
    expect(field("Frecuencia semanal (opcional)").value).toBe("2");
    expect(payment()).toBeNull();
  });

  it("AC-38: lowering the total or changing the frequency does not send a confirmation", async () => {
    open(existing);
    type("Total de sesiones", "6");
    type("Frecuencia semanal (opcional)", "");
    expect(payment()).toBeNull();

    press("Guardar");

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(mocks.update).toHaveBeenCalledWith({
      packageId: "pkg-1",
      version: existing.version,
      billing: "package",
      totalSessions: 6,
      frequencyPerWeek: null,
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("AC-38: asks for the confirmation when the total goes up", async () => {
    open(existing);
    type("Total de sesiones", "12");
    fireEvent.click(payment()!);

    press("Guardar");

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(mocks.update.mock.calls[0][0]).toMatchObject({ totalSessions: 12, paymentVerified: true });
  });

  it("AC-38: asks for the confirmation when the billing changes", async () => {
    open(existing);

    await chooseBilling("Por sesión");

    expect(payment()).toBeTruthy();
  });

  it("AC-40: shows the rejected total next to its field", async () => {
    const error = "El total no puede ser menor que las citas no reprogramadas del paquete.";
    mocks.update.mockResolvedValue({ ok: false, reason: "totalBelowSessions", error });
    open(existing);
    type("Total de sesiones", "5");

    press("Guardar");

    expect((await screen.findByRole("alert")).textContent).toBe(error);
    expect(field("Total de sesiones").getAttribute("aria-invalid")).toBe("true");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("AC-41: shows that the package changed, and keeps sending the version it was opened with", async () => {
    const error = "El registro cambió mientras tanto. Vuelve a abrir el cronograma.";
    mocks.update.mockResolvedValue({ ok: false, reason: "stale", error });
    const view = open(existing);
    view.rerender(dialog({ ...existing, version: "b".repeat(32) }));

    press("Guardar");

    expect((await screen.findByRole("alert")).textContent).toBe(error);
    expect(mocks.update.mock.calls[0][0]).toMatchObject({ version: existing.version });
    expect(onSaved).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("while saving", () => {
  it("disables the buttons and stays open on Escape", async () => {
    let finish: (result: { ok: true }) => void = () => {};
    mocks.update.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    open(existing);

    press("Guardar");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Cancelar" }) as HTMLButtonElement).disabled).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
    // React keeps every later transition pending while an async one is unsettled.
    await act(async () => finish({ ok: true }));
  });

  it("shows the generic message if the call itself fails, and can be closed", async () => {
    mocks.update.mockRejectedValue(new Error("network"));
    open(existing);

    press("Guardar");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudo completar la acción. Inténtalo de nuevo.",
    );
    const cancel = screen.getByRole("button", { name: "Cancelar" }) as HTMLButtonElement;
    await waitFor(() => expect(cancel.disabled).toBe(false));
    press("Cancelar");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
