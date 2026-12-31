import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  PackageSummary,
  PatientListRow,
  PatientsPage,
  SchedulePackage,
  ScheduleSession,
} from "../types/patients.types";

const {
  listPatientsAction,
  getPatientScheduleAction,
  completeBirthDateAction,
  createPackageAction,
  updatePackageAction,
} = vi.hoisted(() => ({
  listPatientsAction: vi.fn(),
  getPatientScheduleAction: vi.fn(),
  completeBirthDateAction: vi.fn(),
  createPackageAction: vi.fn(),
  updatePackageAction: vi.fn(),
}));
vi.mock("../actions/patients.actions", () => ({
  listPatientsAction,
  getPatientScheduleAction,
  completeBirthDateAction,
  createPackageAction,
  updatePackageAction,
}));

import { PatientsView } from "./PatientsView";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";

function patient(over: Partial<PatientListRow> = {}): PatientListRow {
  return {
    id: "p1",
    docType: "DNI",
    docNumber: "00000001",
    firstNames: "Prueba Uno",
    lastNames: "Ejemplo",
    birthDate: "2015-03-09",
    age: 11,
    classification: "minor",
    packages: [],
    hasPackages: false,
    ...over,
  };
}

const UNO = patient();
const DOS = patient({ id: "p2", docNumber: "00000002", firstNames: "Prueba Dos", age: 30, classification: "adult" });

function pageOf(rows: PatientListRow[], over: Partial<PatientsPage<PatientListRow>> = {}): PatientsPage<PatientListRow> {
  return { rows, total: rows.length, page: 1, pageCount: 1, ...over };
}

const ok = (rows: PatientListRow[], over: Partial<PatientsPage<PatientListRow>> = {}) => ({ ok: true, ...pageOf(rows, over) });

const input = () => screen.getByRole("searchbox", { name: "Buscar por nombre o documento" });
const type = (value: string) => fireEvent.change(input(), { target: { value } });
const wait = (ms = 300) => act(() => vi.advanceTimersByTimeAsync(ms));
const click = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

function deferred() {
  let resolve!: (value: unknown) => void;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
}

const flush = () => act(() => new Promise<void>((r) => setTimeout(r, 50)));

// jsdom has no animations, so a closed panel is gone at once. With one that never ends, it stays mounted
// as it does in a browser while it animates out.
async function keepAnimatingOut() {
  const animation = { finished: new Promise(() => {}), effect: { getTiming: () => ({ duration: 200, iterations: 1 }) } };
  Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [animation] });
}
const stopAnimations = () => void Reflect.deleteProperty(Element.prototype, "getAnimations");

function summary(over: Partial<PackageSummary> = {}): PackageSummary {
  return { id: "k1", billing: "package", totalSessions: 8, used: 3, therapies: ["LENGUAJE"], ...over };
}

function session(over: Partial<ScheduleSession> = {}): ScheduleSession {
  return {
    id: "s1",
    sessionDate: "2026-01-05",
    startTime: "16:20",
    timeText: "4:20 PM",
    therapy: "LENGUAJE",
    status: "attended",
    therapist: "Terapeuta Uno",
    professionalId: null,
    notes: "Nota inventada",
    ...over,
  };
}

function schedulePackage(over: Partial<SchedulePackage> = {}): SchedulePackage {
  return {
    id: "k1",
    imported: true,
    billing: "package",
    totalSessions: 8,
    frequencyPerWeek: null,
    version: "v1",
    sessions: [session()],
    ...over,
  };
}

const rowOf = (name: string) => screen.getByRole("cell", { name }).closest("tr")!;
const packagesOf = (name: string) =>
  within(rowOf(name))
    .queryAllByRole("listitem")
    .map((item) => [...item.querySelectorAll("p, span")].map((node) => node.textContent));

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

describe("PatientsView packages", () => {
  afterEach(cleanup);

  it("AC-09: shows every package in progress with its own billing, therapies and sessions, without adding them", () => {
    const packages = [
      summary({ therapies: ["LENGUAJE", "OCUPACIONAL"] }),
      summary({ id: "k2", totalSessions: 1, used: 0, therapies: ["PSICOLOGIA"] }),
    ];
    render(<PatientsView initialPage={pageOf([patient({ packages, hasPackages: true }), DOS])} />);

    for (const name of ["Paquete", "Sesiones", "Cronograma"]) {
      expect(screen.getByRole("columnheader", { name })).toBeTruthy();
    }
    expect(packagesOf("Ejemplo, Prueba Uno")).toEqual([
      ["Paquete de 8 sesiones", "LENGUAJE, OCUPACIONAL", "3 / 8 usadas"],
      ["Paquete de 1 sesión", "PSICOLOGIA", "0 / 1 usadas"],
    ]);
    expect(rowOf("Ejemplo, Prueba Uno").textContent).not.toContain("3 / 9");
  });

  it("AC-09: without pending sessions shows only the last package, the one the server sends", () => {
    const packages = [summary({ id: "k2", totalSessions: 4, used: 4 })];
    render(<PatientsView initialPage={pageOf([patient({ packages, hasPackages: true })])} />);
    expect(packagesOf("Ejemplo, Prueba Uno")).toEqual([["Paquete de 4 sesiones", "LENGUAJE", "4 / 4 usadas"]]);
  });

  it("AC-09: a package billed per session shows the used ones without a total", () => {
    const packages = [
      summary({ billing: "per_session", totalSessions: null, used: 5 }),
      summary({ id: "k2", billing: "per_session", totalSessions: null, used: 1, therapies: [] }),
    ];
    render(<PatientsView initialPage={pageOf([patient({ packages, hasPackages: true })])} />);
    expect(packagesOf("Ejemplo, Prueba Uno")).toEqual([
      ["Por sesión", "LENGUAJE", "5 usadas"],
      ["Por sesión", "Por completar", "1 usada"],
    ]);
  });

  it("AC-09: a patient without packages shows Sin cronograma and no access to it", () => {
    render(<PatientsView initialPage={pageOf([UNO, patient({ ...DOS, packages: [summary()], hasPackages: true })])} />);
    const row = within(rowOf("Ejemplo, Prueba Uno"));
    expect(row.getByText("Sin cronograma")).toBeTruthy();
    expect(row.getByRole("button", { name: "Paquetes de Prueba Uno Ejemplo" })).toBeTruthy();
    expect(row.queryByRole("button", { name: /cronograma/i })).toBeNull();
    expect(screen.getByRole("button", { name: "Ver cronograma de Prueba Dos Ejemplo" })).toBeTruthy();
  });
});

describe("PatientsView schedule", () => {
  beforeEach(() => void getPatientScheduleAction.mockReset());
  afterEach(cleanup);

  const WITH_PACKAGES = patient({ packages: [summary()], hasPackages: true });

  async function openSchedule() {
    render(<PatientsView initialPage={pageOf([WITH_PACKAGES, DOS])} />);
    const opener = screen.getByRole("button", { name: "Ver cronograma de Prueba Uno Ejemplo" });
    opener.focus();
    fireEvent.click(opener);
    await flush();
    return { opener, dialog: within(screen.getByRole("dialog", { name: "Cronograma de Prueba Uno Ejemplo" })) };
  }

  const cellsOf = (table: HTMLElement) =>
    within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));

  it("AC-10: shows every package with its sessions read only, keeps the URL and returns focus", async () => {
    const url = window.location.href;
    getPatientScheduleAction.mockResolvedValue({
      ok: true,
      notesHidden: false,
      packages: [
        schedulePackage(),
        schedulePackage({
          id: "k2",
          billing: "per_session",
          totalSessions: null,
          sessions: [
            session({ id: "s2", startTime: null, timeText: "4 y 20", status: "pending", notes: null }),
            session({
              id: "s3",
              sessionDate: null,
              startTime: null,
              timeText: null,
              therapy: null,
              status: "rescheduled",
              therapist: null,
              notes: null,
            }),
          ],
        }),
      ],
    });
    const { opener, dialog } = await openSchedule();

    expect(getPatientScheduleAction.mock.calls).toEqual([[{ patientId: "p1" }]]);
    expect(cellsOf(dialog.getByRole("table", { name: "Paquete 1: 8 sesiones" }))).toEqual([
      ["05/01/2026", "16:20", "LENGUAJE", "Asistió", "Terapeuta Uno", "Nota inventada"],
    ]);
    expect(cellsOf(dialog.getByRole("table", { name: "Paquete 2: Por sesión" }))).toEqual([
      ["05/01/2026", "4 y 20", "LENGUAJE", "Pendiente", "Terapeuta Uno", "Por completar"],
      ["Por completar", "Por completar", "Por completar", "Reprogramada", "Por completar", "Por completar"],
    ]);
    expect(dialog.getAllByText("En curso")).toHaveLength(1);
    expect(dialog.getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent)).toEqual(
      ["Cerrar", "Nuevo paquete", "Editar paquete 1", "Editar paquete 2"],
    );
    for (const role of ["textbox", "combobox", "checkbox", "switch"]) expect(dialog.queryByRole(role)).toBeNull();
    expect(window.location.href).toBe(url);

    fireEvent.click(dialog.getByRole("button", { name: "Cerrar" }));
    await flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("AC-10: announces the loading state until the schedule arrives", async () => {
    const pending = deferred();
    getPatientScheduleAction.mockReturnValue(pending.promise);
    const { dialog } = await openSchedule();
    expect(dialog.getByRole("status").textContent).toBe("Cargando cronograma…");
    await act(async () => pending.resolve({ ok: true, notesHidden: false, packages: [schedulePackage()] }));
    expect(dialog.queryByRole("status")).toBeNull();
    expect(dialog.getByRole("table")).toBeTruthy();
  });

  it.each([
    ["a failure result", () => Promise.resolve({ ok: false, error: GENERIC_ERROR })],
    ["a rejected call", () => Promise.reject(new Error("network"))],
  ])("AC-10: shows a generic error on %s", async (_name, fail) => {
    getPatientScheduleAction.mockImplementation(fail);
    const { dialog } = await openSchedule();
    expect(dialog.getByRole("alert").textContent).toBe(GENERIC_ERROR);
  });

  it("AC-35: says Notas ocultas and has no notes column when the server hides them", async () => {
    getPatientScheduleAction.mockResolvedValue({
      ok: true,
      notesHidden: true,
      packages: [schedulePackage({ sessions: [session({ notes: null })] })],
    });
    const { dialog } = await openSchedule();
    expect(dialog.getByText("Notas ocultas")).toBeTruthy();
    expect(dialog.queryByRole("columnheader", { name: "Notas" })).toBeNull();
    expect(dialog.getAllByRole("cell")).toHaveLength(5);
  });

  // The next patient can be opened while the dialog still animates out, or once it is gone.
  describe.each([
    ["while the dialog is closing", keepAnimatingOut],
    ["once the dialog is closed", async () => {}],
  ])("AC-10: late answers of another patient, %s", (name, beforeClosing) => {
    afterEach(stopAnimations);

    const DOS_WITH_PACKAGES = patient({ ...DOS, packages: [summary({ id: "k2" })], hasPackages: true });
    const answer = (therapist: string) => ({
      ok: true,
      notesHidden: false,
      packages: [schedulePackage({ sessions: [session({ therapist })] })],
    });
    const resolveWith = (pending: ReturnType<typeof deferred>, therapist: string) =>
      act(async () => pending.resolve(answer(therapist)));

    async function openAndCloseUno() {
      const uno = deferred();
      const dos = deferred();
      getPatientScheduleAction.mockImplementation(({ patientId }) => (patientId === "p1" ? uno : dos).promise);
      render(<PatientsView initialPage={pageOf([WITH_PACKAGES, DOS_WITH_PACKAGES])} />);
      fireEvent.click(screen.getByRole("button", { name: "Ver cronograma de Prueba Uno Ejemplo" }));
      await flush();
      await beforeClosing();
      fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
      await flush();
      const closing = name === "while the dialog is closing";
      expect(document.querySelectorAll("[data-slot=dialog-content]")).toHaveLength(closing ? 1 : 0);
      return { uno, dos };
    }

    async function openDos() {
      fireEvent.click(screen.getByRole("button", { name: "Ver cronograma de Prueba Dos Ejemplo", hidden: true }));
      await flush();
      return within(screen.getByRole("dialog", { name: "Cronograma de Prueba Dos Ejemplo" }));
    }

    it("keeps the schedule on screen when the previous one arrives after it", async () => {
      const { uno, dos } = await openAndCloseUno();
      const dialog = await openDos();
      await resolveWith(dos, "Terapeuta Dos");
      await resolveWith(uno, "Terapeuta Uno");
      expect(dialog.getByText("Terapeuta Dos")).toBeTruthy();
      expect(dialog.queryByText("Terapeuta Uno")).toBeNull();
    });

    it("keeps loading when the previous one arrives first", async () => {
      const { uno, dos } = await openAndCloseUno();
      const dialog = await openDos();
      await resolveWith(uno, "Terapeuta Uno");
      expect(dialog.getByRole("status").textContent).toBe("Cargando cronograma…");
      expect(dialog.queryByText("Terapeuta Uno")).toBeNull();
      await resolveWith(dos, "Terapeuta Dos");
      expect(dialog.getByText("Terapeuta Dos")).toBeTruthy();
      expect(dialog.queryByText("Terapeuta Uno")).toBeNull();
    });

    it("shows nothing of an answer that arrives with the dialog closed", async () => {
      const { uno, dos } = await openAndCloseUno();
      await resolveWith(uno, "Terapeuta Uno");
      expect(screen.queryByRole("dialog", { name: "Cronograma de Prueba Dos Ejemplo" })).toBeNull();
      const dialog = await openDos();
      expect(dialog.getByRole("status").textContent).toBe("Cargando cronograma…");
      expect(screen.queryByText("Terapeuta Uno")).toBeNull();
      await resolveWith(dos, "Terapeuta Dos");
      expect(dialog.getByText("Terapeuta Dos")).toBeTruthy();
    });
  });

  it("AC-10: an answer that arrives with the dialog closed does not open it", async () => {
    const pending = deferred();
    getPatientScheduleAction.mockReturnValue(pending.promise);
    const { dialog } = await openSchedule();
    fireEvent.click(dialog.getByRole("button", { name: "Cerrar" }));
    await flush();
    await act(async () => pending.resolve({ ok: true, notesHidden: false, packages: [schedulePackage()] }));
    await flush();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("Terapeuta Uno")).toBeNull();
  });
});

describe("PatientsView package editing", () => {
  beforeEach(() => {
    listPatientsAction.mockReset();
    getPatientScheduleAction.mockReset();
    createPackageAction.mockReset().mockResolvedValue({ ok: true });
    updatePackageAction.mockReset().mockResolvedValue({ ok: true });
  });
  afterEach(cleanup);

  const scheduleOf = (...packages: SchedulePackage[]) => ({ ok: true, notesHidden: false, packages });
  const WITH_PACKAGES = patient({ packages: [summary()], hasPackages: true });

  async function open(name: string) {
    const opener = screen.getByRole("button", { name });
    opener.focus();
    fireEvent.click(opener);
    await flush();
  }
  const press = async (name: string) => {
    fireEvent.click(screen.getByRole("button", { name }));
    await flush();
  };
  const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const confirmPayment = () => fireEvent.click(screen.getByRole("switch", { name: "Pago verificado en recepción" }));

  it("AC-36: creates the first package of a patient and refreshes the schedule and the list", async () => {
    const SAVED_ROW = patient({ packages: [summary({ used: 0 })], hasPackages: true });
    getPatientScheduleAction
      .mockResolvedValueOnce(scheduleOf())
      .mockResolvedValue(scheduleOf(schedulePackage({ imported: false, sessions: [] })));
    listPatientsAction.mockResolvedValue(ok([SAVED_ROW]));
    render(<PatientsView initialPage={pageOf([UNO])} />);
    await open("Paquetes de Prueba Uno Ejemplo");
    expect(within(screen.getByRole("dialog")).getByText("Sin cronograma")).toBeTruthy();

    // Focused first, as a click does in a browser: the form gives the focus back to it.
    await open("Nuevo paquete");
    fill("Total de sesiones", "8");
    confirmPayment();
    await press("Guardar");

    expect(createPackageAction.mock.calls).toEqual([
      [{ patientId: "p1", billing: "package", totalSessions: 8, frequencyPerWeek: null, paymentVerified: true }],
    ]);
    expect(listPatientsAction.mock.calls).toEqual([[{ q: "", page: 1 }]]);
    const dialog = within(screen.getByRole("dialog", { name: "Cronograma de Prueba Uno Ejemplo" }));
    expect(dialog.getByRole("heading", { name: "Paquete 1: 8 sesiones" })).toBeTruthy();
    expect(document.activeElement).toBe(dialog.getByRole("button", { name: "Nuevo paquete" }));

    await press("Cerrar");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Ver cronograma de Prueba Uno Ejemplo" }));
    expect(packagesOf("Ejemplo, Prueba Uno")).toEqual([["Paquete de 8 sesiones", "LENGUAJE", "0 / 8 usadas"]]);
  });

  it("AC-39: edits a package and reloads the schedule and the page on screen", async () => {
    getPatientScheduleAction
      .mockResolvedValueOnce(scheduleOf(schedulePackage()))
      .mockResolvedValue(scheduleOf(schedulePackage({ frequencyPerWeek: 2, version: "v2" })));
    listPatientsAction.mockResolvedValue(ok([WITH_PACKAGES], { total: 9, page: 2, pageCount: 2 }));
    render(<PatientsView initialPage={pageOf([DOS], { total: 9, pageCount: 2 })} />);
    await press("Página siguiente");
    await open("Ver cronograma de Prueba Uno Ejemplo");

    await press("Editar paquete 1");
    fill("Frecuencia semanal (opcional)", "2");
    await press("Guardar");

    expect(updatePackageAction.mock.calls).toEqual([
      [{ packageId: "k1", version: "v1", billing: "package", totalSessions: 8, frequencyPerWeek: 2 }],
    ]);
    expect(listPatientsAction.mock.calls).toEqual([[{ q: "", page: 2 }], [{ q: "", page: 2 }]]);
    expect(getPatientScheduleAction).toHaveBeenCalledTimes(2);
    expect(within(screen.getByRole("dialog")).getByText("2 por semana")).toBeTruthy();
  });

  it("AC-39: after a stale answer, reloads the schedule before the package can be edited again", async () => {
    const error = "El registro cambió mientras tanto. Vuelve a abrir el cronograma.";
    const reload = deferred();
    getPatientScheduleAction.mockResolvedValueOnce(scheduleOf(schedulePackage())).mockReturnValue(reload.promise);
    updatePackageAction.mockResolvedValueOnce({ ok: false, reason: "stale", error });
    listPatientsAction.mockResolvedValue(ok([WITH_PACKAGES]));
    render(<PatientsView initialPage={pageOf([WITH_PACKAGES])} />);
    await open("Ver cronograma de Prueba Uno Ejemplo");

    await press("Editar paquete 1");
    await press("Guardar");
    expect(screen.getByRole("alert").textContent).toBe(error);
    await press("Cancelar");
    expect(listPatientsAction).not.toHaveBeenCalled();

    await press("Editar paquete 1");
    expect(screen.queryByRole("heading", { name: "Editar paquete" })).toBeNull();

    await act(async () => reload.resolve(scheduleOf(schedulePackage({ version: "v2" }))));
    await press("Editar paquete 1");
    await press("Guardar");
    expect(updatePackageAction).toHaveBeenLastCalledWith(expect.objectContaining({ version: "v2" }));
  });
});

describe("PatientsView birth date", () => {
  beforeEach(() => void completeBirthDateAction.mockReset());
  afterEach(cleanup);
  afterEach(stopAnimations);

  const NO_DATE = patient({
    birthDate: null,
    age: null,
    classification: null,
    packages: [summary()],
    hasPackages: true,
  });
  // The action answers with a Patient, without packages.
  const SAVED = {
    id: "p1",
    docType: "DNI",
    docNumber: "00000001",
    firstNames: "Prueba Uno",
    lastNames: "Ejemplo",
    birthDate: "2014-02-03",
    age: 12,
    classification: "minor",
  };

  const openSheet = async (name: string) => {
    fireEvent.click(screen.getByRole("button", { name: `Ver ficha de ${name}`, hidden: true }));
    await flush();
  };
  const save = async (value: string) => {
    fireEvent.change(screen.getByLabelText("Fecha de nacimiento"), { target: { value } });
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Guardar fecha" })));
  };
  const closeSheet = async () => {
    fireEvent.click(screen.getAllByRole("button", { name: "Cerrar" })[0]);
    await flush();
  };

  it("AC-11: a completed date shows the age in the sheet and the list, and keeps the packages", async () => {
    completeBirthDateAction.mockResolvedValue({ ok: true, patient: SAVED });
    render(<PatientsView initialPage={pageOf([NO_DATE, DOS])} />);
    await openSheet("Prueba Uno Ejemplo");
    await save("2014-02-03");

    expect(completeBirthDateAction.mock.calls).toEqual([[{ patientId: "p1", birthDate: "2014-02-03" }]]);
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("03/02/2014")).toBeTruthy();
    expect(dialog.getByText("12 años")).toBeTruthy();
    expect(dialog.queryByRole("form")).toBeNull();

    await closeSheet();
    const row = within(rowOf("Ejemplo, Prueba Uno"));
    expect(row.getByRole("cell", { name: "12" })).toBeTruthy();
    expect(row.getByRole("button", { name: "Ver cronograma de Prueba Uno Ejemplo" })).toBeTruthy();
    expect(packagesOf("Ejemplo, Prueba Uno")).toEqual([["Paquete de 8 sesiones", "LENGUAJE", "3 / 8 usadas"]]);
    expect(within(rowOf("Ejemplo, Prueba Dos")).getByRole("cell", { name: "30" })).toBeTruthy();
  });

  it("AC-11: an answer that arrives with another patient open updates only the row", async () => {
    const pending = deferred();
    completeBirthDateAction.mockReturnValue(pending.promise);
    render(<PatientsView initialPage={pageOf([NO_DATE, DOS])} />);
    await openSheet("Prueba Uno Ejemplo");
    await save("2014-02-03");
    await closeSheet();
    await openSheet("Prueba Dos Ejemplo");
    await act(async () => pending.resolve({ ok: true, patient: SAVED }));

    expect(within(screen.getByRole("dialog")).getByText("Prueba Dos")).toBeTruthy();
    await closeSheet();
    expect(within(rowOf("Ejemplo, Prueba Uno")).getByRole("cell", { name: "12" })).toBeTruthy();
  });

  it.each([
    ["malformed", "", "Escribe una fecha válida."],
    ["before 1900", "1899-12-31", "La fecha no puede ser anterior a 1900."],
    ["future", "2999-01-01", "La fecha no puede ser futura."],
  ])("AC-34: rejects a %s date and changes nothing", async (_name, value, message) => {
    render(<PatientsView initialPage={pageOf([NO_DATE])} />);
    await openSheet("Prueba Uno Ejemplo");
    await save(value);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(completeBirthDateAction).not.toHaveBeenCalled();
    await closeSheet();
    expect(screen.getByRole("cell", { name: "Por completar" })).toBeTruthy();
  });

  it("AC-34: warns when somebody else already completed the date and changes nothing", async () => {
    const error = "El paciente ya tiene fecha de nacimiento. Vuelve a cargar el listado.";
    completeBirthDateAction.mockResolvedValue({ ok: false, error });
    render(<PatientsView initialPage={pageOf([NO_DATE])} />);
    await openSheet("Prueba Uno Ejemplo");
    await save("2014-02-03");
    expect(screen.getByRole("alert").textContent).toBe(error);
    expect(within(screen.getByRole("dialog")).getAllByText("Por completar")).toHaveLength(2);
    await closeSheet();
    expect(screen.getByRole("cell", { name: "Por completar" })).toBeTruthy();
  });

  describe("AC-65: with a list load in progress", () => {
    beforeEach(() => {
      listPatientsAction.mockReset();
      completeBirthDateAction.mockResolvedValue({ ok: true, patient: SAVED });
    });

    // Real timers: fake ones left behind break the focus handling of the sheet in later tests.
    const afterSearchDelay = () => act(() => new Promise<void>((r) => setTimeout(r, 350)));
    // The load was asked for before the date was saved, so it answers with the previous data.
    const STALE = ok([NO_DATE, DOS], { total: 9, pageCount: 2 });

    it.each([
      ["a search", async () => (type("prueba"), await afterSearchDelay())],
      ["a page change", () => click("Página siguiente")],
    ])("keeps the saved age after %s answers with the previous data", async (_name, startLoad) => {
      const pending = deferred();
      listPatientsAction.mockReturnValue(pending.promise);
      render(<PatientsView initialPage={pageOf([NO_DATE, DOS], { total: 9, pageCount: 2 })} />);
      await startLoad();
      await openSheet("Prueba Uno Ejemplo");
      await save("2014-02-03");
      await closeSheet();
      await act(async () => pending.resolve(STALE));

      expect(within(rowOf("Ejemplo, Prueba Uno")).getByRole("cell", { name: "12" })).toBeTruthy();
      expect(packagesOf("Ejemplo, Prueba Uno")).toEqual([["Paquete de 8 sesiones", "LENGUAJE", "3 / 8 usadas"]]);
      expect(screen.getByRole("table").closest("[aria-busy]")!.getAttribute("aria-busy")).toBe("false");
      await openSheet("Prueba Uno Ejemplo");
      expect(within(screen.getByRole("dialog")).getByText("12 años")).toBeTruthy();
    });
  });

  const SAVED_NOTICE = "Fecha de nacimiento guardada.";
  const DOS_NO_DATE = patient({ ...DOS, birthDate: null, age: null, classification: null });
  const field = () => screen.getByLabelText("Fecha de nacimiento");
  // Saves with the focus on the button, as a click does in a browser.
  const saveFromButton = async () => {
    screen.getByRole("button", { name: "Guardar fecha" }).focus();
    await save("2014-02-03");
  };

  it("AC-11: announces the saved date and leaves the focus on the title of the sheet", async () => {
    const pending = deferred();
    completeBirthDateAction.mockReturnValue(pending.promise);
    render(<PatientsView initialPage={pageOf([NO_DATE])} />);
    await openSheet("Prueba Uno Ejemplo");
    const status = screen.getByRole("status");
    await saveFromButton();
    expect(status.textContent).toBe("");

    await act(async () => pending.resolve({ ok: true, patient: SAVED }));
    await flush();
    // The same node: a live region has to exist before its text changes.
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe(SAVED_NOTICE);
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Ficha de paciente" }));

    await closeSheet();
    await openSheet("Prueba Uno Ejemplo");
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("AC-11: the notice does not pass to a patient opened while the sheet is closing", async () => {
    completeBirthDateAction.mockResolvedValue({ ok: true, patient: SAVED });
    render(<PatientsView initialPage={pageOf([NO_DATE, DOS])} />);
    await openSheet("Prueba Uno Ejemplo");
    await saveFromButton();
    expect(screen.getByRole("status").textContent).toBe(SAVED_NOTICE);
    await keepAnimatingOut();
    await closeSheet();
    await openSheet("Prueba Dos Ejemplo");
    expect(within(screen.getByRole("dialog")).getByText("Prueba Dos")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it.each([
    ["a failure result", () => Promise.resolve({ ok: false, error: GENERIC_ERROR })],
    ["a rejected call", () => Promise.reject(new Error("network"))],
  ])("AC-11: returns the focus to the field on %s", async (_name, fail) => {
    completeBirthDateAction.mockImplementation(fail);
    render(<PatientsView initialPage={pageOf([NO_DATE])} />);
    await openSheet("Prueba Uno Ejemplo");
    await saveFromButton();
    await flush();
    expect(screen.getByRole("alert").textContent).toBe(GENERIC_ERROR);
    expect(field()).toHaveProperty("value", "2014-02-03");
    expect(document.activeElement).toBe(field());
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("AC-34: returns the focus to the field when the date is not valid", async () => {
    render(<PatientsView initialPage={pageOf([NO_DATE])} />);
    await openSheet("Prueba Uno Ejemplo");
    screen.getByRole("button", { name: "Guardar fecha" }).focus();
    await save("");
    expect(document.activeElement).toBe(field());
  });

  describe.each([
    ["a saved date", { ok: true, patient: SAVED }],
    ["a failure", { ok: false, error: GENERIC_ERROR }],
  ])("AC-11: %s that arrives late", (_name, answer) => {
    async function saveUno() {
      const pending = deferred();
      completeBirthDateAction.mockReturnValue(pending.promise);
      render(<PatientsView initialPage={pageOf([NO_DATE, DOS_NO_DATE])} />);
      const opener = screen.getByRole("button", { name: "Ver ficha de Prueba Uno Ejemplo" });
      opener.focus();
      await openSheet("Prueba Uno Ejemplo");
      await saveFromButton();
      return { opener, answerNow: () => act(async () => pending.resolve(answer)) };
    }

    it("does not take the focus from another control of the sheet", async () => {
      const { answerNow } = await saveUno();
      const close = screen.getAllByRole("button", { name: "Cerrar" })[0];
      close.focus();
      await answerNow();
      await flush();
      expect(document.activeElement).toBe(close);
    });

    it("leaves the focus on the row when the sheet is closed", async () => {
      const { opener, answerNow } = await saveUno();
      await closeSheet();
      await answerNow();
      await flush();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(opener);
      expect(screen.queryByText(SAVED_NOTICE)).toBeNull();
    });

    it("does not move the focus into a sheet that is closing", async () => {
      const { answerNow } = await saveUno();
      await keepAnimatingOut();
      await closeSheet();
      const focused = document.activeElement;
      await answerNow();
      await flush();
      expect(document.querySelectorAll("[data-slot=sheet-content]")).toHaveLength(1);
      expect(document.activeElement).toBe(focused);
    });

    it.each([
      ["while the sheet is closing", keepAnimatingOut],
      ["once the sheet is closed", async () => {}],
    ])("neither moves the focus nor tells anything to another patient opened %s", async (_when, beforeClosing) => {
      const { answerNow } = await saveUno();
      await beforeClosing();
      await closeSheet();
      await openSheet("Prueba Dos Ejemplo");
      const focused = document.activeElement;
      await answerNow();
      await flush();
      expect(within(screen.getByRole("dialog")).getByText("Prueba Dos")).toBeTruthy();
      expect(document.activeElement).toBe(focused);
      expect(screen.getByRole("status").textContent).toBe("");
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });
});
