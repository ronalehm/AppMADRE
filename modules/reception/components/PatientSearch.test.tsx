import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import { PatientSearch } from "./PatientSearch";

vi.mock("server-only", () => ({}));

const NO_MATCH = "No encontramos a nadie con ese nombre o documento";

function search(value: string) {
  fireEvent.change(screen.getByLabelText("Buscar por nombre, DNI o CE"), { target: { value } });
}

describe("PatientSearch", () => {
  afterEach(cleanup);

  it("shows no results and no message with an empty or blank field", () => {
    render(<PatientSearch patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />);

    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.queryByText(NO_MATCH)).toBeNull();

    search("   ");

    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.queryByText(NO_MATCH)).toBeNull();
  });

  it("finds by partial name ignoring case and accents, with document and client", () => {
    render(<PatientSearch patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />);

    search("ALVARO");

    const result = screen.getByRole("listitem");
    expect(within(result).getByText("Álvaro Ejemplo")).toBeDefined();
    expect(within(result).getByText("DNI 00000001")).toBeDefined();
    expect(within(result).getByText("Rosa Ejemplo")).toBeDefined();
  });

  it.each([
    ["00000004", "Inés Demo", "DNI 00000004"],
    ["000000003", "Martín Ficticio", "CE 000000003"],
  ])("finds by document number %s", (docNumber, name, document) => {
    render(<PatientSearch patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />);

    search(docNumber);

    const result = screen.getByRole("listitem");
    expect(within(result).getByText(name)).toBeDefined();
    expect(within(result).getByText(document)).toBeDefined();
  });

  it("shows the no-match message", () => {
    render(<PatientSearch patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />);

    search("zzz");

    expect(screen.getByRole("status").textContent).toBe(NO_MATCH);
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("presents the phone as the client's, never as the patient's", () => {
    render(<PatientSearch patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />);

    search("Álvaro");

    const client = screen.getByRole("group", { name: "Cliente que paga" });
    expect(within(client).getByText("Rosa Ejemplo")).toBeDefined();
    expect(within(client).getByText("Teléfono del cliente: 000 000 001")).toBeDefined();
    expect(within(client).queryByText("Es la misma persona que el paciente")).toBeNull();
    expect(screen.getAllByText(/000 000 001/)).toHaveLength(1);
  });

  it("indicates when the patient is also the client", () => {
    render(<PatientSearch patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />);

    search("José");

    const client = screen.getByRole("group", { name: "Cliente que paga" });
    expect(within(client).getByText("Es la misma persona que el paciente")).toBeDefined();
    expect(within(client).getByText("Teléfono del cliente: 000 000 002")).toBeDefined();
  });
});
