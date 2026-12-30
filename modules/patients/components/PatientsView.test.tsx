import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Patient, PatientsPage } from "../types/patients.types";

const listPatientsAction = vi.hoisted(() => vi.fn());
vi.mock("../actions/patients.actions", () => ({ listPatientsAction }));

import { PatientsView } from "./PatientsView";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

function patient(over: Partial<Patient> = {}): Patient {
  return {
    id: "p1",
    docType: "DNI",
    docNumber: "00000001",
    firstNames: "Prueba Uno",
    lastNames: "Ejemplo",
    birthDate: "2015-03-09",
    age: 11,
    classification: "minor",
    ...over,
  };
}

const UNO = patient();
const DOS = patient({ id: "p2", docNumber: "00000002", firstNames: "Prueba Dos", age: 30, classification: "adult" });

function pageOf(rows: Patient[], over: Partial<PatientsPage> = {}): PatientsPage {
  return { rows, total: rows.length, page: 1, pageCount: 1, ...over };
}

const ok = (rows: Patient[], over: Partial<PatientsPage> = {}) => ({ ok: true, ...pageOf(rows, over) });

const input = () => screen.getByRole("searchbox", { name: "Buscar por nombre o documento" });
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const wait = (ms = 300) => act(() => vi.advanceTimersByTimeAsync(ms));
const click = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

function deferred() {
  let resolve!: (value: unknown) => void;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
}

describe("PatientsView list", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    listPatientsAction.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows the first page received from the server without calling the action", async () => {
    render(<PatientsView initialPage={pageOf([DOS, UNO], { total: 9, pageCount: 2 })} />);
    await wait(1000);
    expect(screen.getByText("Ejemplo, Prueba Uno")).toBeTruthy();
    expect(screen.getByText("Ejemplo, Prueba Dos")).toBeTruthy();
    expect(screen.getByText("DNI 00000001")).toBeTruthy();
    expect(screen.getByText("1–2 de 9 pacientes")).toBeTruthy();
    expect(screen.getByText("Página 1 de 2")).toBeTruthy();
    expect(listPatientsAction).not.toHaveBeenCalled();
  });

  it("AC-07: shows Por completar as the age of a patient without a birth date", () => {
    render(<PatientsView initialPage={pageOf([patient({ birthDate: null, age: null, classification: null })])} />);
    expect(screen.getByRole("cell", { name: "Por completar" })).toBeTruthy();
  });

  it("AC-15/AC-20: searches once after a pause and keeps the URL unchanged", async () => {
    listPatientsAction.mockResolvedValue(ok([DOS]));
    const url = window.location.href;
    render(<PatientsView initialPage={pageOf([UNO])} />);
    type("prueba");
    await wait(200);
    type("prueba dos");
    await wait(299);
    expect(listPatientsAction).not.toHaveBeenCalled();
    await wait(1);
    expect(listPatientsAction.mock.calls).toEqual([[{ q: "prueba dos", page: 1 }]]);
    expect(screen.getByText("Ejemplo, Prueba Dos")).toBeTruthy();
    expect(screen.queryByText("Ejemplo, Prueba Uno")).toBeNull();
    expect(window.location.href).toBe(url);
  });

  it("AC-23/AC-24: sends decomposed accents and letter-only documents as typed, for the server to normalize", async () => {
    listPatientsAction.mockResolvedValue(ok([DOS]));
    render(<PatientsView initialPage={pageOf([UNO])} />);
    for (const term of ["Nun\u0303ez", "abcd efgh"]) {
      type(term);
      await wait();
      expect(listPatientsAction).toHaveBeenLastCalledWith({ q: term, page: 1 });
    }
  });

  it("AC-16: paginates with the current term and goes back to page 1 when the term changes", async () => {
    listPatientsAction.mockResolvedValue(ok([DOS], { total: 17, pageCount: 3, page: 2 }));
    render(<PatientsView initialPage={pageOf([UNO], { total: 17, pageCount: 3 })} />);
    expect(screen.getByRole("button", { name: "Página anterior" })).toHaveProperty("disabled", true);
    await click("Página siguiente");
    expect(listPatientsAction).toHaveBeenLastCalledWith({ q: "", page: 2 });
    expect(screen.getByText("Página 2 de 3")).toBeTruthy();
    expect(screen.getByText("9–9 de 17 pacientes")).toBeTruthy();
    await click("Página anterior");
    expect(listPatientsAction).toHaveBeenLastCalledWith({ q: "", page: 1 });
    type("ejemplo");
    await wait();
    expect(listPatientsAction).toHaveBeenLastCalledWith({ q: "ejemplo", page: 1 });
  });

  it("a page change during a pending search asks for page 1 of the typed term, only once", async () => {
    listPatientsAction.mockResolvedValue(ok([DOS]));
    render(<PatientsView initialPage={pageOf([UNO], { total: 9, pageCount: 2 })} />);
    type("dos");
    await click("Página siguiente");
    await wait(1000);
    expect(listPatientsAction.mock.calls).toEqual([[{ q: "dos", page: 1 }]]);
  });

  it("discards a late response of a previous term", async () => {
    const first = deferred();
    const second = deferred();
    listPatientsAction.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    render(<PatientsView initialPage={pageOf([])} />);
    type("uno");
    await wait();
    type("dos");
    await wait();
    await act(async () => second.resolve(ok([DOS])));
    await act(async () => first.resolve(ok([UNO])));
    expect(screen.getByText("Ejemplo, Prueba Dos")).toBeTruthy();
    expect(screen.queryByText("Ejemplo, Prueba Uno")).toBeNull();
  });

  it("discards a response that arrives while the next term is still waiting", async () => {
    const first = deferred();
    listPatientsAction.mockReturnValueOnce(first.promise);
    render(<PatientsView initialPage={pageOf([])} />);
    type("uno");
    await wait();
    type("dos");
    await act(async () => first.resolve(ok([UNO])));
    expect(screen.queryByText("Ejemplo, Prueba Uno")).toBeNull();
  });

  it("AC-16: shows Sin resultados when nothing matches", async () => {
    listPatientsAction.mockResolvedValue(ok([]));
    render(<PatientsView initialPage={pageOf([UNO])} />);
    type("50%_");
    await wait();
    expect(listPatientsAction).toHaveBeenLastCalledWith({ q: "50%_", page: 1 });
    expect(screen.getByText("Sin resultados")).toBeTruthy();
    expect(screen.getByText("0 resultados")).toBeTruthy();
  });

  it.each([
    ["a failure result", () => Promise.resolve({ ok: false, error: GENERIC_ERROR })],
    ["a rejected call", () => Promise.reject(new Error("network"))],
  ])("shows a generic error on %s and clears it on the next success", async (_name, fail) => {
    listPatientsAction.mockImplementationOnce(fail).mockResolvedValue(ok([DOS]));
    render(<PatientsView initialPage={pageOf([UNO])} />);
    type("dos");
    await wait();
    expect(screen.getByRole("status").textContent).toBe(GENERIC_ERROR);
    expect(screen.getByText("Ejemplo, Prueba Uno")).toBeTruthy();
    type("prueba dos");
    await wait();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("does not search after leaving the page", async () => {
    const { unmount } = render(<PatientsView initialPage={pageOf([UNO])} />);
    type("dos");
    unmount();
    await wait(1000);
    expect(listPatientsAction).not.toHaveBeenCalled();
  });
});

describe("PatientsView detail sheet", () => {
  afterEach(cleanup);

  const flush = () => act(() => new Promise<void>((r) => setTimeout(r, 50)));

  it("AC-17/AC-20: shows identification without contact data, keeps the URL and returns focus to the row", async () => {
    const url = window.location.href;
    render(<PatientsView initialPage={pageOf([UNO, DOS])} />);
    const opener = screen.getByRole("button", { name: "Ver ficha de Prueba Dos Ejemplo" });
    opener.focus();
    fireEvent.click(opener);
    await flush();

    const dialog = within(await screen.findByRole("dialog"));
    for (const text of ["DNI 00000002", "Prueba Dos", "Ejemplo", "09/03/2015", "30 años", "Adulto"]) {
      expect(dialog.getByText(text)).toBeTruthy();
    }
    expect(screen.getByRole("dialog").textContent).not.toMatch(/celular|teléfono|correo|@/i);
    expect(window.location.href).toBe(url);

    fireEvent.click(dialog.getAllByRole("button", { name: "Cerrar" })[0]);
    await flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("AC-07: shows Por completar for birth date and age, without classification", async () => {
    render(<PatientsView initialPage={pageOf([patient({ birthDate: null, age: null, classification: null })])} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver ficha de Prueba Uno Ejemplo" }));
    await flush();

    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getAllByText("Por completar")).toHaveLength(2);
    expect(screen.getByRole("dialog").textContent).not.toMatch(/Adulto|Niño o adolescente|años?\b|null|NaN/);
  });
});
