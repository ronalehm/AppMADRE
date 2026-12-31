import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findPatientAction } from "@/modules/patients/actions/patients.actions";
import type { Patient } from "@/modules/patients";
import { getAdmissionContextAction, registerAdmissionAction } from "../actions/admissions.actions";
import { NewAttention } from "./NewAttention";
import type { AdmissionCatalogService } from "./ServiceSearch";

vi.mock("@/modules/patients/actions/patients.actions", () => ({
  findPatientAction: vi.fn(),
  registerPatientAction: vi.fn(),
}));
vi.mock("../actions/admissions.actions", () => ({
  getAdmissionContextAction: vi.fn(),
  registerAdmissionAction: vi.fn(),
}));
// Only the pure search: the public API also carries the catalog screen and its actions.
vi.mock("@/modules/catalog", () => vi.importActual("@/modules/catalog/utils/catalogRules"));

const service = (
  id: number,
  code: string,
  name: string,
  category: string,
  admissionRoute: AdmissionCatalogService["admissionRoute"],
) => ({ id, code, name, category, admissionRoute, participants: "single" }) as AdmissionCatalogService;

const services = [
  service(1, "001-ConAdu", "Consulta adultos", "Consulta psicológica", "consultation"),
  service(5, "005-PsiInd", "Sesión individual", "Psicoterapia", "therapeutic"),
  service(9, "009-EstTem", "Estimulación temprana", "Estimulación", "direct"),
];

const patient = (id: string, docNumber: string, firstNames: string) =>
  ({
    id,
    docType: "DNI",
    docNumber,
    firstNames,
    lastNames: "Rojas",
    birthDate: "1990-05-01",
    age: 36,
    classification: "adult",
  }) as Patient;

const ANA = patient("3f0c8f0e-1d0b-4c1a-9b9e-2f5f4f9a1c11", "12345678", "Ana");
const LUIS = patient("7a1d2b3c-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "87654321", "Luis");

const find = vi.mocked(findPatientAction);
const getContext = vi.mocked(getAdmissionContextAction);
const register = vi.mocked(registerAdmissionAction);

const context = (previouslyRegistered: boolean) => ({ ok: true, previouslyRegistered }) as const;
const saved = (outcome: "enabled" | "prior_consultation" | "no_contract") =>
  ({ ok: true, admissionId: "a1", outcome, createdAt: "2026-07-15T15:00:00.000Z" }) as const;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

beforeEach(() => {
  find.mockImplementation(async (input) => {
    const { docNumber } = input as { docNumber: string };
    return { ok: true, patient: docNumber === LUIS.docNumber ? LUIS : ANA };
  });
  getContext.mockResolvedValue(context(true));
  register.mockResolvedValue(saved("enabled"));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const setup = () => render(<NewAttention services={services} actorEmail="recepcion@example.com" />);

const docNumber = () => screen.getByLabelText<HTMLInputElement>("Número de documento");
const combobox = () => screen.queryByRole("combobox", { name: "Servicio" });
const skeleton = () => document.querySelector('[data-slot="skeleton"]');
const admission = () => screen.queryByRole("heading", { name: "Servicio y admisión" });
const newAttention = () => screen.queryByRole("button", { name: "Nueva atención" });

async function identify({ docNumber: value, firstNames }: Patient = ANA) {
  fireEvent.change(docNumber(), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
  await screen.findByText(firstNames);
}

async function choose(name: string) {
  const input = await screen.findByRole("combobox", { name: "Servicio" });
  fireEvent.input(input, { target: { value: name }, inputType: "insertText" });
  fireEvent.click(await screen.findByRole("option", { name: new RegExp(name) }));
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
}

async function saveDirectService() {
  await choose("Estimulación temprana");
  fireEvent.change(screen.getByLabelText("Motivo"), { target: { value: "Control" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar admisión" }));
}

describe("NewAttention", () => {
  it("AC-11: without a patient there is no admission, under a section title", () => {
    setup();

    // The host page owns the h1.
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Nueva atención" })).toBeTruthy();
    expect(admission()).toBeNull();
    expect(skeleton()).toBeNull();
    expect(getContext).not.toHaveBeenCalled();
  });

  it("AC-26: focus starts in the document number and moves to the service search", async () => {
    setup();
    expect(document.activeElement).toBe(docNumber());

    await identify();

    await waitFor(() => expect(combobox()).not.toBeNull());
    expect(document.activeElement).toBe(combobox());
    expect(getContext).toHaveBeenCalledWith({ patientIds: [ANA.id] });
  });

  it("AC-33: shows a skeleton while the context arrives", async () => {
    const pending = deferred<ReturnType<typeof context>>();
    getContext.mockReturnValue(pending.promise);
    setup();

    await identify();

    expect(skeleton()).not.toBeNull();
    expect(admission()).toBeNull();

    pending.resolve(context(true));
    await waitFor(() => expect(admission()).not.toBeNull());
    expect(skeleton()).toBeNull();
  });

  it.each([
    ["a server error", () => Promise.resolve({ ok: false, error: "Falló el servidor." } as const), "Falló el servidor."],
    [
      "a request without answer",
      () => Promise.reject(new Error("offline")),
      "No se pudo completar la acción. Inténtalo de nuevo.",
    ],
  ])("AC-33: after %s shows the error and retries, without questions", async (_case, fail, message) => {
    getContext.mockImplementationOnce(fail);
    setup();

    await identify();

    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(admission()).toBeNull();
    expect(skeleton()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => expect(admission()).not.toBeNull());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(getContext).toHaveBeenCalledTimes(2);
  });

  it.each([
    [true, "Se evalúa como paciente previo"],
    [false, "Se evalúa como paciente nuevo (ficha creada hoy)"],
  ])("asks by what the server says: previouslyRegistered %s", async (previouslyRegistered, text) => {
    getContext.mockResolvedValue(context(previouslyRegistered));
    setup();
    await identify();

    await choose("Sesión individual");

    expect(screen.getByText(text)).toBeTruthy();
  });

  it("changing the document removes the admission and its answers", async () => {
    setup();
    await identify();
    await choose("Estimulación temprana");

    fireEvent.change(docNumber(), { target: { value: LUIS.docNumber } });
    expect(admission()).toBeNull();

    await identify(LUIS);
    await waitFor(() => expect(combobox()).not.toBeNull());
    expect((combobox() as HTMLInputElement).value).toBe("");
    expect(screen.queryByLabelText("Motivo")).toBeNull();
    expect(getContext).toHaveBeenLastCalledWith({ patientIds: [LUIS.id] });
  });

  it("ignores the late context of a previous patient", async () => {
    const first = deferred<ReturnType<typeof context>>();
    getContext.mockReturnValueOnce(first.promise).mockResolvedValue(context(false));
    setup();
    await identify();
    await identify(LUIS);
    await choose("Sesión individual");

    first.resolve(context(true));
    await first.promise;

    expect(screen.getByText("Se evalúa como paciente nuevo (ficha creada hoy)")).toBeTruthy();
  });

  it("AC-32: replaces the form with the result, author and Lima time", async () => {
    setup();
    await identify();
    await saveDirectService();

    await waitFor(() => expect(newAttention()).not.toBeNull());
    const result = screen.getAllByRole("status").find((item) => item.textContent?.includes("Admisión registrada"));
    for (const text of [
      "Ana Rojas",
      "009-EstTem · Estimulación temprana",
      "Estimulación",
      "recepcion@example.com",
      "10:00",
    ]) {
      expect(result?.textContent).toContain(text);
    }
    expect(document.activeElement).toBe(newAttention());
    expect(screen.queryByRole("form", { name: "Servicio y admisión" })).toBeNull();
    // The patient stays on screen.
    expect(screen.getByText("Documento")).toBeTruthy();
  });

  it("AC-32: a prior consultation shows the requested and the recorded service", async () => {
    getContext.mockResolvedValue(context(false));
    register.mockResolvedValue(saved("prior_consultation"));
    setup();
    await identify();
    await choose("Sesión individual");
    const press = (group: string, name: string) =>
      fireEvent.click(
        screen.getByRole("group", { name: group }).querySelectorAll("button")[name === "Sí" ? 0 : 1],
      );
    press("¿Trae referencia, documento, informe o diagnóstico preliminar?", "No");
    press("¿Acepta una consulta psicológica previa?", "Sí");
    const input = screen.getByRole("combobox", { name: "Servicio de consulta" });
    fireEvent.input(input, { target: { value: "adultos" }, inputType: "insertText" });
    fireEvent.click(await screen.findByRole("option", { name: /Consulta adultos/ }));
    fireEvent.change(screen.getByLabelText("Motivo de la consulta"), { target: { value: "Orientación" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar admisión" }));

    await waitFor(() => expect(newAttention()).not.toBeNull());
    expect(screen.getByRole("heading", { name: "Consulta previa registrada" })).toBeTruthy();
    expect(screen.getByText("005-PsiInd · Sesión individual")).toBeTruthy();
    expect(screen.getByText("001-ConAdu · Consulta adultos")).toBeTruthy();
  });

  it("AC-32, AC-26: «Nueva atención» leaves the screen as it opens", async () => {
    setup();
    await identify();
    await saveDirectService();
    await waitFor(() => expect(newAttention()).not.toBeNull());

    fireEvent.click(newAttention() as HTMLElement);

    expect(docNumber().value).toBe("");
    expect(document.activeElement).toBe(docNumber());
    expect(screen.getByRole("button", { name: "DNI" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByText("Ana")).toBeNull();
    expect(screen.queryByText("Admisión registrada")).toBeNull();
    expect(admission()).toBeNull();
  });

  it("does not show a late result under another patient", async () => {
    const pending = deferred<ReturnType<typeof saved>>();
    register.mockReturnValue(pending.promise);
    setup();
    await identify();
    await saveDirectService();

    await identify(LUIS);
    await waitFor(() => expect(combobox()).not.toBeNull());
    pending.resolve(saved("enabled"));
    await pending.promise;

    expect(newAttention()).toBeNull();
    expect(combobox()).not.toBeNull();
  });
});
