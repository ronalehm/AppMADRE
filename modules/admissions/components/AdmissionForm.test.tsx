import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerAdmissionAction } from "../actions/admissions.actions";
import { AdmissionForm } from "./AdmissionForm";
import type { AdmissionCatalogService } from "./ServiceSearch";

vi.mock("../actions/admissions.actions", () => ({ registerAdmissionAction: vi.fn() }));
vi.mock("@/modules/patients", () => ({ todayInLima: () => "2026-07-15" }));
// Only the pure search: the public API also carries the catalog screen and its actions.
vi.mock("@/modules/catalog", () => vi.importActual("@/modules/catalog/utils/catalogRules"));

const service = (
  id: number,
  code: string,
  name: string,
  category: string,
  admissionRoute: AdmissionCatalogService["admissionRoute"],
  participants: AdmissionCatalogService["participants"] = "single",
) => ({ id, code, name, category, admissionRoute, participants }) as AdmissionCatalogService;

const services = [
  service(1, "001-ConAdu", "Consulta adultos", "Consulta psicológica", "consultation"),
  service(3, "003-ConPar", "Consulta de pareja", "Consulta psicológica", "consultation", "couple"),
  service(5, "005-PsiInd", "Sesión individual", "Psicoterapia", "therapeutic"),
  service(8, "008-PsiFam", "Sesión familiar", "Psicoterapia", "therapeutic", "family"),
  service(9, "009-EstTem", "Estimulación temprana", "Estimulación", "direct"),
  service(12, "012-OnlAte", "Atención en línea", "Atención online", "online"),
];

const PATIENT_ID = "3f0c8f0e-1d0b-4c1a-9b9e-2f5f4f9a1c11";
const onSaved = vi.fn();
const register = vi.mocked(registerAdmissionAction);
const saved = (outcome: "enabled" | "prior_consultation" | "no_contract") =>
  ({ ok: true, admissionId: "a1", outcome, createdAt: "2026-07-15T15:00:00.000Z" }) as const;

beforeEach(() => {
  register.mockResolvedValue(saved("enabled"));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const setup = (previouslyRegistered = true) =>
  render(
    <AdmissionForm
      patientId={PATIENT_ID}
      previouslyRegistered={previouslyRegistered}
      services={services}
      onSaved={onSaved}
    />,
  );

const search = (label = "Servicio") => screen.getByRole("combobox", { name: label });
// The list only opens for typed text: the event needs an `inputType`.
const typeSearch = (value: string, label?: string) =>
  fireEvent.input(search(label), { target: { value }, inputType: "insertText" });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function choose(name: string, label = "Servicio") {
  typeSearch(name, label);
  fireEvent.click(await screen.findByRole("option", { name: new RegExp(name) }));
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
}

const question = (name: string) => within(screen.getByRole("group", { name }));
const answer = (name: string, option: "Sí" | "No") =>
  fireEvent.click(question(name).getByRole("button", { name: option }));
const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar admisión" }));
const pending = () =>
  within(screen.getByText("Falta:").parentElement as HTMLElement)
    .getAllByRole("button")
    .map((button) => button.textContent);
const sent = (call = 0) => register.mock.calls[call][0] as Record<string, unknown>;

const ACTIVE = "¿Tiene tratamiento vigente?";
const SUPPORT = "¿Tiene sustento?";
const NEW_SUPPORT = "¿Trae referencia, documento, informe o diagnóstico preliminar?";
const VALID = "¿La indicación es vigente, pertinente y válida?";
const ONLINE = "¿La atención elegida es de terapia?";
const OFFER = "¿Acepta una consulta psicológica previa?";

describe("service search", () => {
  it.each([
    ["estimulacion temprana", "009-EstTem · Estimulación temprana"],
    ["psicologica adultos", "001-ConAdu · Consulta adultos"],
    ["012-onlate", "012-OnlAte · Atención en línea"],
  ])("finds %s without accents, by name, category or code", async (query, option) => {
    setup();
    typeSearch(query);

    const options = await screen.findAllByRole("option");
    expect(options.map((item) => item.textContent)).toEqual([option]);
    expect(screen.getByRole("group", { name: services.find((s) => option.includes(s.name))?.category })).toBeTruthy();
  });

  it("says when nothing matches", async () => {
    setup();
    typeSearch("zzzzzz");

    expect(await screen.findByText("No hay servicios con ese texto")).toBeTruthy();
    expect(screen.queryByRole("option")).toBeNull();
  });

  it.each([
    ["estimulación", 0, "009-EstTem · Estimulación temprana"],
    // Matches 001, 003 (couple), 005 and 008: two arrows down from the first one.
    ["psi", 2, "005-PsiInd · Sesión individual"],
  ])("chooses from «%s» with arrows and Enter without saving", async (query, downs, chosen) => {
    setup();
    const input = search() as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    typeSearch(query);
    await screen.findAllByRole("option");
    for (let step = 0; step < downs; step++) fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(input.value).toBe(chosen));
    expect(register).not.toHaveBeenCalled();
    expect(screen.queryByText("Elige un servicio.")).toBeNull();
  });

  it("shows the category of the chosen service, without a price", async () => {
    setup();
    expect(screen.queryByText(/Categoría:/)).toBeNull();
    await choose("Estimulación temprana");

    expect((search() as HTMLInputElement).value).toBe("009-EstTem · Estimulación temprana");
    expect(screen.getByText("Categoría: Estimulación")).toBeTruthy();
    expect(search().getAttribute("aria-describedby")).toBe(screen.getByText("Categoría: Estimulación").id);
    expect(screen.queryByText(/S\/|precio/i)).toBeNull();

    await choose("Sesión individual");
    expect(screen.getByText("Categoría: Psicoterapia")).toBeTruthy();
    expect(screen.queryByText("Categoría: Estimulación")).toBeNull();
  });

  it("disables couple and family services", async () => {
    setup();
    typeSearch("sesion");

    const family = await screen.findByRole("option", { name: /Sesión familiar/ });
    expect(family.getAttribute("aria-disabled")).toBe("true");
    expect(family.textContent).toContain("Disponible más adelante");
    fireEvent.click(family);
    expect(screen.queryByRole("group", { name: SUPPORT })).toBeNull();
  });
});

describe("questions per route", () => {
  it("asks only the reason on a direct service", async () => {
    setup();
    await choose("Estimulación temprana");

    expect(screen.getByLabelText("Motivo")).toBeTruthy();
    expect(screen.queryByRole("group", { name: SUPPORT })).toBeNull();
    expect(screen.queryByRole("group", { name: ONLINE })).toBeNull();
  });

  it("asks online whether it is therapy, and then follows that branch", async () => {
    setup();
    await choose("Atención en línea");
    expect(screen.queryByLabelText("Motivo")).toBeNull();
    expect(pending()).toEqual(["Si es de terapia"]);

    answer(ONLINE, "No");
    expect(pending()).toEqual(["Motivo"]);
    answer(ONLINE, "Sí");
    expect(pending()).toEqual(["Tratamiento vigente", "Última atención", "Sustento"]);
  });

  it("asks a previous patient the three questions", async () => {
    setup();
    await choose("Sesión individual");

    expect(screen.getByText("Se evalúa como paciente previo")).toBeTruthy();
    expect(screen.getByRole("group", { name: ACTIVE })).toBeTruthy();
    expect(screen.getByLabelText("Última atención clínica", { selector: "input" })).toBeTruthy();
    expect(screen.getByRole("group", { name: SUPPORT })).toBeTruthy();
    expect(screen.queryByLabelText("Motivo")).toBeNull();
  });

  it("asks a new patient only for the support", async () => {
    setup(false);
    await choose("Sesión individual");

    expect(screen.getByText("Se evalúa como paciente nuevo (ficha creada hoy)")).toBeTruthy();
    expect(screen.queryByRole("group", { name: ACTIVE })).toBeNull();
    expect(screen.queryByText("Última atención clínica")).toBeNull();
    expect(pending()).toEqual(["Sustento"]);
  });

  it("marks only the chosen yes/no option", async () => {
    setup();
    await choose("Sesión individual");
    const marks = () =>
      question(ACTIVE)
        .getAllByRole("button")
        .map((button) => [button.getAttribute("aria-pressed"), !!button.querySelector("svg")]);
    expect(marks()).toEqual([["false", false], ["false", false]]);

    answer(ACTIVE, "No");
    expect(marks()).toEqual([["false", false], ["true", true]]);
    answer(ACTIVE, "No");
    expect(marks()).toEqual([["false", false], ["true", true]]);
  });
});

describe("pending answers and expected outcome", () => {
  it("lists what is missing in order and moves the focus to it", async () => {
    setup();
    await choose("Sesión individual");
    expect(pending()).toEqual(["Tratamiento vigente", "Última atención", "Sustento"]);
    expect(screen.queryByText(/Al guardar/)).toBeNull();
    expect(screen.queryByRole("group", { name: OFFER })).toBeNull();

    answer(ACTIVE, "Sí");
    answer(SUPPORT, "Sí");
    expect(pending()).toEqual(["Última atención", "Referencia del sustento", "Indicación válida"]);
    fireEvent.click(screen.getByRole("button", { name: "Última atención" }));
    expect(document.activeElement).toBe(document.querySelector('input[type="date"]'));
    fireEvent.click(screen.getByRole("button", { name: "Indicación válida" }));
    expect(document.activeElement).toBe(question(VALID).getByRole("button", { name: "Sí" }));
  });

  it("enables the therapy without asking a reason", async () => {
    setup();
    await choose("Sesión individual");
    answer(ACTIVE, "Sí");
    fireEvent.click(screen.getByRole("button", { name: "No consta" }));
    answer(SUPPORT, "Sí");
    type("¿En qué se basa el sustento?", "Informe del colegio");
    answer(VALID, "Sí");

    expect(screen.getByText("Listo para guardar")).toBeTruthy();
    expect(screen.getByText("Al guardar: Terapia habilitada")).toBeTruthy();
    expect(screen.queryByLabelText("Motivo")).toBeNull();
    save();

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(onSaved.mock.calls[0][0]).toMatchObject({ outcome: "enabled", title: "Terapia habilitada" });
    expect(sent()).toMatchObject({
      patientIds: [PATIENT_ID],
      serviceId: 5,
      reason: null,
      consultation: null,
      therapy: { activeTreatment: true, lastAttention: { known: false }, hasSupport: true, indicationValid: true },
    });
  });

  it.each([
    ["sin sustento", "No", null],
    ["indicación no válida", "Sí", "No"],
    ["sin tratamiento vigente ni atención en los últimos 12 meses", "Sí", "Sí"],
  ] as const)("offers a prior consultation: %s", async (reason, support, valid) => {
    setup();
    await choose("Sesión individual");
    answer(ACTIVE, "No");
    fireEvent.click(screen.getByRole("button", { name: "No consta" }));
    answer(SUPPORT, support);
    if (valid) {
      type("¿En qué se basa el sustento?", "Informe");
      answer(VALID, valid);
    }

    expect(screen.getByText(`La terapia no se habilita: ${reason}.`)).toBeTruthy();
    expect(pending()).toEqual(["Consulta previa"]);
    answer(OFFER, "No");
    expect(screen.getByText("Al guardar: Finalizado sin contratación")).toBeTruthy();
  });

  it("registers an accepted prior consultation", async () => {
    register.mockResolvedValue(saved("prior_consultation"));
    setup(false);
    await choose("Sesión individual");
    answer(NEW_SUPPORT, "No");
    answer(OFFER, "Sí");
    expect(pending()).toEqual(["Servicio de consulta", "Motivo de la consulta"]);
    await choose("Consulta adultos", "Servicio de consulta");
    type("Motivo de la consulta", "Orientación");
    expect(screen.getByText("Al guardar: Consulta previa registrada")).toBeTruthy();
    save();

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(onSaved.mock.calls[0][0]).toMatchObject({ consultationService: { id: 1 }, service: { id: 5 } });
    expect(sent().consultation).toEqual({ accepted: true, serviceId: 1, reason: "Orientación" });
  });
});

describe("errors", () => {
  it("asks for the service without calling the action", () => {
    setup();
    save();

    expect(screen.getByText("Elige un servicio.")).toBeTruthy();
    expect(search().getAttribute("aria-invalid")).toBe("true");
    expect(register).not.toHaveBeenCalled();
  });

  it("shows each missing answer next to its field, focuses the first and clears on correction", async () => {
    setup();
    await choose("Sesión individual");
    save();

    expect(screen.getByText("Indica si hay tratamiento vigente.")).toBeTruthy();
    expect(screen.getByText("Indica la última atención o «No consta».")).toBeTruthy();
    expect(question(SUPPORT).getByRole("button", { name: "Sí" })).toBeTruthy();
    expect(screen.getByRole("group", { name: SUPPORT }).getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(question(ACTIVE).getByRole("button", { name: "Sí" }));
    expect(register).not.toHaveBeenCalled();

    answer(ACTIVE, "Sí");
    expect(screen.queryByText("Indica si hay tratamiento vigente.")).toBeNull();
    expect(screen.getByText("Indica la última atención o «No consta».")).toBeTruthy();
  });

  it("rejects a future date", async () => {
    setup();
    await choose("Sesión individual");
    answer(ACTIVE, "No");
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: "2026-07-16" } });
    save();

    expect(screen.getByText("La fecha no puede ser futura.")).toBeTruthy();
    expect(document.activeElement).toBe(document.querySelector('input[type="date"]'));
    expect(screen.queryByRole("group", { name: OFFER })).toBeNull();
    expect(register).not.toHaveBeenCalled();
  });

  it("keeps the answers on a server error, with the same request id on retry", async () => {
    register.mockResolvedValueOnce({ ok: false, error: "Revisa las respuestas.", fieldErrors: { reason: "Muy corto." } });
    setup();
    await choose("Estimulación temprana");
    type("Motivo", "Apoyo");
    save();

    expect(await screen.findByText("Muy corto.")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Revisa las respuestas.");
    expect(document.activeElement).toBe(screen.getByLabelText("Motivo"));
    expect((screen.getByLabelText("Motivo") as HTMLTextAreaElement).value).toBe("Apoyo");
    expect(onSaved).not.toHaveBeenCalled();

    await waitFor(() => expect(screen.getByRole("button", { name: "Guardar admisión" })).toHaveProperty("disabled", false));
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(sent(1).requestId).toBe(sent(0).requestId);
  });

  it("shows a general error when the action fails, and renews the request id with another service", async () => {
    register.mockRejectedValueOnce(new Error("network"));
    setup();
    await choose("Estimulación temprana");
    type("Motivo", "Apoyo");
    save();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudo completar la acción. Inténtalo de nuevo.",
    );

    await choose("Consulta adultos");
    expect((screen.getByLabelText("Motivo") as HTMLTextAreaElement).value).toBe("");
    type("Motivo", "Otro");
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(sent(1).requestId).not.toBe(sent(0).requestId);
  });
});

describe("keyboard", () => {
  it.each(["ctrlKey", "metaKey"])("saves once with %s+Enter in a Textarea", async (modifier) => {
    let finish = () => {};
    register.mockReturnValue(new Promise((resolve) => (finish = () => resolve(saved("enabled")))));
    setup();
    await choose("Estimulación temprana");
    type("Motivo", "Apoyo");
    const reason = screen.getByLabelText("Motivo");

    fireEvent.keyDown(reason, { key: "Enter" });
    expect(register).not.toHaveBeenCalled();

    fireEvent.keyDown(reason, { key: "Enter", [modifier]: true });
    fireEvent.keyDown(reason, { key: "Enter", [modifier]: true });
    const button = screen.getByRole("button", { name: "Guardando…" });
    expect(button).toHaveProperty("disabled", true);
    fireEvent.click(button);
    expect(register).toHaveBeenCalledTimes(1);

    finish();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  });

  it("saves with Enter in a single line field", async () => {
    setup(false);
    await choose("Sesión individual");
    answer(NEW_SUPPORT, "Sí");
    type("¿En qué se basa el sustento?", "Referencia médica");
    answer(VALID, "Sí");
    fireEvent.keyDown(screen.getByLabelText("¿En qué se basa el sustento?"), { key: "Enter" });

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(register).toHaveBeenCalledTimes(1);
  });
});
