import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CatalogService } from "../types/catalog.types";
import { CatalogView } from "./CatalogView";

const actions = vi.hoisted(() => ({ setActive: vi.fn(), history: vi.fn() }));

vi.mock("../actions/catalog.actions", () => ({
  setServiceActiveAction: actions.setActive,
  getCatalogHistoryAction: actions.history,
  createServiceAction: vi.fn(),
  updateServiceAction: vi.fn(),
  createCategoryAction: vi.fn(),
  renameCategoryAction: vi.fn(),
}));

const perSession = (
  id: number,
  code: string,
  category: string,
  name: string,
  priceCents: number,
): CatalogService => ({
  id,
  code,
  abbreviation: code.split("-")[1],
  categoryCode: "001-Con",
  category,
  name,
  billing: "per_session",
  priceCents,
  includedSessions: null,
  scope: null,
});

const services: CatalogService[] = [
  perSession(2, "002-ConAdu", "Consulta psicológica", "Adultos", 6000),
  perSession(10, "010-EspAte", "Terapias especializadas", "Atención y concentración", 5000),
  perSession(22, "022-OnlNin", "Atención online", "Niños y adolescentes", 4000),
  {
    id: 27,
    code: "027-IntNin",
    abbreviation: "IntNin",
    categoryCode: "008-Int",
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
      "Adultos002-ConAdu",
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
      "Evaluación e informe027-IntNin",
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

  it("RN-01: shows the code of the category", () => {
    render(<CatalogView services={services} />);
    choose("Servicios integrales");

    expect(screen.getByText("008-Int")).toBeTruthy();
  });

  it.each(["002", "conadu", "002-conadu"])("AC-06: finds a service by %j", (query) => {
    render(<CatalogView services={services} />);
    choose("Servicios integrales");

    search(query);

    expect(screen.getByText("002-ConAdu")).toBeTruthy();
    expect(screen.queryByText("010-EspAte")).toBeNull();
  });

  it("says when the catalog is empty", () => {
    render(<CatalogView services={[]} />);

    expect(screen.getByText("Todavía no hay servicios cargados.")).toBeTruthy();
    expect(screen.queryByLabelText("Buscar servicio")).toBeNull();
  });
});

describe("CatalogView for administration", () => {
  const categoryList = [
    { id: 1, name: "Consulta psicológica", abbreviation: "Con", code: "001-Con" },
    { id: 2, name: "Sin servicios", abbreviation: "Sin", code: "009-Sin" },
  ];
  const managed = [
    { ...services[0], categoryId: 1, active: true },
    { ...perSession(11, "033-ConAnt", "Consulta psicológica", "Antiguo", 3000), categoryId: 1, active: false },
  ];
  const admin = () => render(<CatalogView services={managed} categories={categoryList} />);
  const rowOf = (code: string) => within(screen.getByText(code).closest("tr")!);

  it("AC-02: offers no editing to someone who only reads", () => {
    render(<CatalogView services={services} />);

    for (const name of [/Nuevo servicio/, /Nueva categoría/, /Renombrar/, /Editar/, /Desactivar/, /Historial/]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("offers creating, renaming and editing to administration", () => {
    admin();

    fireEvent.click(rowOf("002-ConAdu").getByRole("button", { name: `Editar ${services[0].name}` }));

    expect(screen.getByRole("dialog", { name: "Editar servicio" })).toBeTruthy();
  });

  it.each([
    [`Historial de ${services[0].name}`, "service", services[0].id, services[0].name],
    ["Historial de la categoría Consulta psicológica", "category", 1, "Consulta psicológica"],
  ])("AC-09: %j opens that history", async (button, entity, id, name) => {
    actions.history.mockResolvedValue({ ok: true, changes: [] });
    admin();

    fireEvent.click(screen.getByRole("button", { name: button }));

    expect(screen.getByRole("dialog", { name: `Historial de ${name}` })).toBeTruthy();
    expect(actions.history).toHaveBeenCalledWith({ entity, id });
    expect(await screen.findByText("Todavía no hay cambios registrados.")).toBeTruthy();
  });

  it("AC-02: marks a deactivated service and lets it be activated again", async () => {
    actions.setActive.mockResolvedValue({ ok: true });
    admin();

    expect(rowOf("033-ConAnt").getByText("Desactivado")).toBeTruthy();
    fireEvent.click(rowOf("033-ConAnt").getByRole("button", { name: "Activar Antiguo" }));

    await waitFor(() => expect(actions.setActive).toHaveBeenCalledWith({ id: 11, active: true }));
  });

  it("says why a change of state failed", async () => {
    actions.setActive.mockResolvedValue({ ok: false, error: "No se pudo." });
    admin();

    fireEvent.click(rowOf("002-ConAdu").getByRole("button", { name: `Desactivar ${services[0].name}` }));

    expect((await screen.findByRole("alert")).textContent).toBe(`${services[0].name}: No se pudo.`);
    choose("Sin servicios");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a category that has no services yet, so it can be filled or renamed", () => {
    admin();

    choose("Sin servicios");

    expect(screen.getByText("Esta categoría todavía no tiene servicios.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Renombrar categoría Sin servicios" })).toBeTruthy();
    expect(screen.getByText("009-Sin")).toBeTruthy();
  });
});
