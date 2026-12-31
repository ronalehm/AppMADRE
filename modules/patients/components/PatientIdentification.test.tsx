import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Patient } from "../types/patients.types";

const actions = vi.hoisted(() => ({ findPatientAction: vi.fn(), registerPatientAction: vi.fn() }));
vi.mock("../actions/patients.actions", () => actions);

import { PatientIdentification } from "./PatientIdentification";

const GENERIC = "No se pudo completar la acción. Inténtalo de nuevo.";

const PATIENT: Patient = {
  id: "11111111-1111-4111-8111-111111111111",
  docType: "DNI",
  docNumber: "00000001",
  firstNames: "Prueba Uno",
  lastNames: "Ejemplo",
  birthDate: "2015-03-09",
  age: 11,
  classification: "minor",
};

const input = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) => fireEvent.change(input(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const status = () => screen.getByRole("status").textContent;
const registerButton = () => screen.queryByRole("button", { name: "Registrar paciente" });

function search(number: string) {
  type("Número de documento", number);
  click("Buscar");
}

function fill(firstNames = "Prueba Uno", lastNames = "Ejemplo", birthDate = "2015-03-09") {
  type("Nombres", firstNames);
  type("Apellidos", lastNames);
  type("Fecha de nacimiento", birthDate);
}

/** Searches a document with no record, leaving the registration form open and ready to use. */
async function searchNotFound(number = "00000001") {
  actions.findPatientAction.mockResolvedValue({ ok: true, patient: null });
  search(number);
  // The form can show up while the search is still pending, with every control disabled and clicks ignored.
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Registrar paciente" }).hasAttribute("disabled")).toBe(false);
    expect(screen.getByRole("button", { name: "Buscar" }).hasAttribute("disabled")).toBe(false);
  });
}

/** The error text linked to a field through aria-describedby. */
function errorOf(label: string): string | null {
  const id = input(label).getAttribute("aria-describedby");
  return id ? (document.getElementById(id)?.textContent ?? null) : null;
}

beforeEach(() => {
  actions.findPatientAction.mockReset();
  actions.registerPatientAction.mockReset();
  render(<PatientIdentification />);
});

afterEach(cleanup);

describe("PatientIdentification", () => {
  it("AC-01: shows an existing patient as already registered, without the registration form", async () => {
    actions.findPatientAction.mockResolvedValue({ ok: true, patient: PATIENT });
    search("00000001");

    await waitFor(() => expect(status()).toBe("Paciente ya registrado"));
    expect(screen.getByText("Prueba Uno")).toBeTruthy();
    expect(screen.getByText("Ejemplo")).toBeTruthy();
    expect(screen.getByText("DNI 00000001")).toBeTruthy();
    expect(screen.getByText("09/03/2015")).toBeTruthy();
    expect(screen.getByText("11 años")).toBeTruthy();
    expect(screen.getByText("Niño o adolescente")).toBeTruthy();
    expect(registerButton()).toBeNull();
    expect(screen.queryByLabelText("Nombres")).toBeNull();
  });

  it("AC-02: offers registration only after an empty search and registers a new patient", async () => {
    expect(registerButton()).toBeNull();
    await searchNotFound();
    expect(status()).toContain("No hay un paciente");

    actions.registerPatientAction.mockResolvedValue({ ok: true, patient: PATIENT, existed: false });
    fill("  Prueba   Uno ");
    click("Registrar paciente");

    await waitFor(() => expect(status()).toBe("Paciente nuevo"));
    expect(actions.registerPatientAction).toHaveBeenCalledTimes(1);
    expect(actions.registerPatientAction).toHaveBeenCalledWith({
      docType: "DNI",
      docNumber: "00000001",
      firstNames: "Prueba Uno",
      lastNames: "Ejemplo",
      birthDate: "2015-03-09",
    });
    expect(screen.getByText("Prueba Uno")).toBeTruthy();
    expect(screen.getByText("Ejemplo")).toBeTruthy();
    expect(registerButton()).toBeNull();
  });

  it("RN-02: uses the searched document, shown as text, and drops the form when it changes", async () => {
    await searchNotFound();

    const form = screen.getByRole("form", { name: "Registrar paciente" });
    expect(within(form).getByText("DNI 00000001")).toBeTruthy();
    expect(within(form).queryByLabelText("Número de documento")).toBeNull();

    type("Número de documento", "00000002");
    expect(registerButton()).toBeNull();
    expect(status()).toBe("");
  });

  it("RN-02: drops the form when the document type changes", async () => {
    await searchNotFound();
    click("CE");
    expect(registerButton()).toBeNull();
  });

  it("AC-03: searches the number normalised, keeping leading zeros, with the chosen type", async () => {
    actions.findPatientAction.mockResolvedValue({ ok: true, patient: null });
    click("CE");
    search(" 000 000 ab3 ");

    await waitFor(() =>
      expect(actions.findPatientAction).toHaveBeenCalledWith({ docType: "CE", docNumber: "000000AB3" }),
    );
  });

  it("AC-24: marks only the selected document type, DNI by default", () => {
    const state = (name: string) => {
      const item = screen.getByRole("button", { name });
      return [item.getAttribute("aria-pressed"), item.querySelector("svg.lucide-check") !== null];
    };

    expect(state("DNI")).toEqual(["true", true]);
    expect(state("CE")).toEqual(["false", false]);

    click("CE");
    expect(state("CE")).toEqual(["true", true]);
    expect(state("DNI")).toEqual(["false", false]);

    // Pressing the selected item again keeps it selected.
    click("CE");
    expect(state("CE")).toEqual(["true", true]);
  });

  it("AC-26: opens with the focus on the document number", () => {
    expect(document.activeElement).toBe(input("Número de documento"));
  });

  it("shows its heading by default and omits it with showHeading={false}", () => {
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    cleanup();
    render(<PatientIdentification showHeading={false} />);

    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(screen.queryByText("Busca por documento a la persona que será atendida.")).toBeNull();
    expect(input("Número de documento")).toBeTruthy();
  });

  describe("onPatientChange", () => {
    const onPatientChange = vi.fn();

    beforeEach(() => {
      onPatientChange.mockReset();
      cleanup();
      render(<PatientIdentification onPatientChange={onPatientChange} />);
    });

    it("sends null when a search starts and then the patient found", async () => {
      actions.findPatientAction.mockResolvedValue({ ok: true, patient: PATIENT });
      type("Número de documento", "00000001");
      onPatientChange.mockClear();
      click("Buscar");

      expect(onPatientChange.mock.calls).toEqual([[null]]);
      await waitFor(() => expect(onPatientChange).toHaveBeenLastCalledWith(PATIENT));
      expect(onPatientChange).toHaveBeenCalledTimes(2);
    });

    it("sends null when the document number or type changes", async () => {
      actions.findPatientAction.mockResolvedValue({ ok: true, patient: PATIENT });
      search("00000001");
      await waitFor(() => expect(onPatientChange).toHaveBeenLastCalledWith(PATIENT));
      await waitFor(() => expect(input("Número de documento").disabled).toBe(false));

      onPatientChange.mockClear();
      type("Número de documento", "00000002");
      expect(onPatientChange.mock.calls).toEqual([[null]]);

      click("CE");
      expect(onPatientChange.mock.calls).toEqual([[null], [null]]);
    });

    it("sends the patient once registered and never one for an empty search", async () => {
      await searchNotFound();
      expect(onPatientChange.mock.calls.every(([patient]) => patient === null)).toBe(true);

      actions.registerPatientAction.mockResolvedValue({ ok: true, patient: PATIENT, existed: false });
      fill();
      click("Registrar paciente");

      await waitFor(() => expect(onPatientChange).toHaveBeenLastCalledWith(PATIENT));
    });
  });

  it.each([
    ["DNI", "1234567", "El DNI tiene 8 dígitos."],
    ["CE", "1234567", "El CE tiene de 8 a 12 letras o números."],
  ])("AC-04: %s %s is a field error and does not search", (docType, number, message) => {
    click(docType);
    search(number);

    expect(errorOf("Número de documento")).toBe(message);
    expect(input("Número de documento").getAttribute("aria-invalid")).toBe("true");
    expect(actions.findPatientAction).not.toHaveBeenCalled();
  });

  it("AC-05: shows an error next to each invalid field, keeps the values and writes nothing", async () => {
    await searchNotFound();
    fill("a".repeat(101), "Ejemplo", "2099-01-01");
    click("Registrar paciente");

    expect(errorOf("Nombres")).toBe("Máximo 100 caracteres.");
    expect(errorOf("Fecha de nacimiento")).toBe("La fecha no puede ser futura.");
    expect(errorOf("Apellidos")).toBeNull();
    expect(input("Apellidos").value).toBe("Ejemplo");

    fill("", "", "1899-12-31");
    click("Registrar paciente");

    expect(errorOf("Nombres")).toBe("Este campo es obligatorio.");
    expect(errorOf("Apellidos")).toBe("Este campo es obligatorio.");
    expect(errorOf("Fecha de nacimiento")).toBe("La fecha no puede ser anterior a 1900.");
    expect(actions.registerPatientAction).not.toHaveBeenCalled();
  });

  it("shows the server field errors and keeps the form", async () => {
    await searchNotFound();
    actions.registerPatientAction.mockResolvedValue({
      ok: false,
      error: GENERIC,
      fieldErrors: { birthDate: "La fecha no puede ser futura." },
    });
    fill();
    click("Registrar paciente");

    await waitFor(() => expect(errorOf("Fecha de nacimiento")).toBe("La fecha no puede ser futura."));
    expect(screen.getByRole("alert").textContent).toBe(GENERIC);
    expect(input("Nombres").value).toBe("Prueba Uno");
  });

  it("AC-06, AC-07: has no classification choice and no contact or guardian fields", async () => {
    await searchNotFound();

    const labels = [...document.querySelectorAll("label")].map((label) => label.textContent);
    expect(labels).toEqual(["Número de documento", "Nombres", "Apellidos", "Fecha de nacimiento"]);
    expect(document.body.textContent).not.toMatch(/celular|teléfono|correo|tutor|cliente|clasificación/i);
  });

  it("AC-09: shows the existing patient when the document was already registered on save", async () => {
    await searchNotFound();
    actions.registerPatientAction.mockResolvedValue({
      ok: true,
      patient: { ...PATIENT, firstNames: "Otra Persona", classification: "adult", age: 30 },
      existed: true,
    });
    fill();
    click("Registrar paciente");

    await waitFor(() => expect(status()).toBe("Paciente ya registrado"));
    expect(screen.getByText("Otra Persona")).toBeTruthy();
    expect(screen.getByText("Adulto")).toBeTruthy();
    expect(registerButton()).toBeNull();
  });

  it("AC-14: shows the generic message of a failed search and offers no registration", async () => {
    actions.findPatientAction.mockResolvedValue({ ok: false, error: GENERIC });
    search("00000001");

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(GENERIC));
    expect(registerButton()).toBeNull();
    expect(input("Número de documento").value).toBe("00000001");
  });

  it("AC-14: keeps the form and shows a generic message when the save request is rejected", async () => {
    await searchNotFound();
    actions.registerPatientAction.mockRejectedValue(new Error("network"));
    fill();
    click("Registrar paciente");

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(GENERIC));
    expect(input("Nombres").value).toBe("Prueba Uno");
  });

  it("AC-14: does not change the URL when searching or saving, and no input has a name", async () => {
    const url = window.location.href;
    await searchNotFound();
    expect([...document.querySelectorAll("input")].filter((field) => field.getAttribute("name"))).toEqual([]);

    actions.registerPatientAction.mockResolvedValue({ ok: true, patient: PATIENT, existed: false });
    fill();
    click("Registrar paciente");

    await waitFor(() => expect(status()).toBe("Paciente nuevo"));
    expect(window.location.href).toBe(url);
  });
});
