import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { CatalogService } from "../types/catalog.types";
import { CatalogView } from "./CatalogView";

const perSession = (code: string, category: string, name: string, priceCents: number): CatalogService => ({
  code,
  category,
  name,
  billing: "per_session",
  priceCents,
  includedSessions: null,
  scope: null,
});

const services: CatalogService[] = [
  perSession("consultaadulto", "Consulta psicológica", "Adultos", 6000),
  perSession("atencion", "Terapias especializadas", "Atención y concentración", 5000),
  perSession("onlinemenor", "Atención online", "Niños y adolescentes", 4000),
  {
    code: "integralmenor",
    category: "Servicios integrales",
    name: "Evaluación e informe",
    billing: "fixed_total",
    priceCents: 50000,
    includedSessions: 6,
    scope: "6 sesiones",
  },
];

afterEach(cleanup);

const categories = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const table = (category: string) => screen.getByRole("table", { name: category });
const headers = (category: string) =>
  within(table(category))
    .getAllByRole("columnheader")
    .map((header) => header.textContent);
const cells = (category: string) =>
  within(table(category))
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
const choose = (category: string) => fireEvent.click(screen.getByRole("button", { name: category }));
const search = (value: string) =>
  fireEvent.change(screen.getByLabelText("Buscar servicio"), { target: { value } });

describe("CatalogView", () => {
  it("shows the title, the read-only sentence and the price note", () => {
    render(<CatalogView services={services} />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Servicios");
    expect(screen.getByText("Precios del centro. Solo consulta.")).toBeTruthy();
    expect(
      screen.getByText("Precios de paquete regular. Incluyen IGV. Las ofertas no están incluidas."),
    ).toBeTruthy();
  });

  it("AC-02: offers every category in the order received and shows only the first", () => {
    render(<CatalogView services={services} />);

    const buttons = within(screen.getByRole("group", { name: "Categoría" })).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Consulta psicológica",
      "Terapias especializadas",
      "Atención online",
      "Servicios integrales",
    ]);
    expect(categories()).toEqual(["Consulta psicológica"]);
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
  });

  it("shows the chosen category and keeps one always selected", () => {
    render(<CatalogView services={services} />);

    choose("Atención online");
    expect(categories()).toEqual(["Atención online"]);

    choose("Atención online");
    expect(categories()).toEqual(["Atención online"]);
  });

  it("AC-03: shows the session price and the four package totals, with the code", () => {
    render(<CatalogView services={services} />);

    expect(headers("Consulta psicológica")).toEqual([
      "Servicio",
      "1 sesión",
      "4 sesiones",
      "8 sesiones",
      "12 sesiones",
      "24 sesiones",
    ]);
    expect(cells("Consulta psicológica")).toEqual([
      "Adultosconsultaadulto",
      "S/ 60.00",
      "S/ 228.00",
      "S/ 432.00",
      "S/ 612.00",
      "S/ 1,180.80",
    ]);
  });

  it("AC-04: shows only the total price and what is included for fixed totals", () => {
    render(<CatalogView services={services} />);
    choose("Servicios integrales");

    expect(headers("Servicios integrales")).toEqual(["Servicio", "Precio total", "Incluye"]);
    expect(cells("Servicios integrales")).toEqual([
      "Evaluación e informeintegralmenor",
      "S/ 500.00",
      "6 sesiones",
    ]);
  });

  it("AC-05: searches every category without accents and returns to the chosen one when cleared", () => {
    render(<CatalogView services={services} />);
    choose("Servicios integrales");

    search("atencion");
    expect(categories()).toEqual(["Terapias especializadas", "Atención online"]);
    expect(screen.queryByRole("group", { name: "Categoría" })).toBeNull();

    search("");
    expect(categories()).toEqual(["Servicios integrales"]);
  });

  it("AC-05: says when nothing matches", () => {
    render(<CatalogView services={services} />);

    search("xyz");

    expect(screen.getByText("No hay servicios con ese nombre.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("says when the catalog is empty", () => {
    render(<CatalogView services={[]} />);

    expect(screen.getByText("Todavía no hay servicios cargados.")).toBeTruthy();
    expect(screen.queryByLabelText("Buscar servicio")).toBeNull();
  });
});
