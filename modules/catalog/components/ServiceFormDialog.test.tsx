import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn() }));

vi.mock("../actions/catalog.actions", () => ({
  createServiceAction: mocks.create,
  updateServiceAction: mocks.update,
}));

import type { ManagedService } from "../types/catalog.types";
import { ServiceFormDialog } from "./ServiceFormDialog";

const categories = [
  { id: 1, name: "Consulta psicológica", abbreviation: "Con", code: "001-Con" },
  { id: 2, name: "Estimulación", abbreviation: "Est", code: "005-Est" },
];

const existing: ManagedService = {
  id: 7,
  categoryId: 2,
  active: true,
  code: "019-EstMot",
  abbreviation: "EstMot",
  categoryCode: "005-Est",
  category: "Estimulación",
  name: "Psicomotriz",
  billing: "per_session",
  priceCents: 4000,
  includedSessions: null,
  scope: null,
};

const onOpenChange = vi.fn();

const open = (service?: ManagedService, defaultCategoryId = 2) =>
  render(
    <ServiceFormDialog
      open
      onOpenChange={onOpenChange}
      categories={categories}
      defaultCategoryId={defaultCategoryId}
      service={service}
    />,
  );

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockResolvedValue({ ok: true });
  mocks.update.mockResolvedValue({ ok: true });
});

afterEach(cleanup);

describe("new service", () => {
  it("AC-04: proposes the category letters and three from the name", () => {
    open(undefined, 1);

    expect(field("Abreviatura").value).toBe("");
    type("Nombre", "Lectura");

    expect(field("Abreviatura").value).toBe("ConLec");
  });

  it("keeps an abbreviation written by hand", () => {
    open();

    type("Abreviatura", "conabc");
    type("Nombre", "Otro nombre");

    expect(field("Abreviatura").value).toBe("conabc");
  });

  it("saves the price in cents, accepting a comma, and closes", async () => {
    open();
    type("Nombre", "Lectura");
    type("Precio (S/)", "45,50");

    press("Guardar");

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(mocks.create).toHaveBeenCalledWith({
      name: "Lectura",
      categoryId: 2,
      abbreviation: "EstLec",
      billing: "per_session",
      priceCents: 4550,
      scope: null,
    });
  });

  it.each(["", "abc", "1.234", "-5"])("AC-03: rejects the price %j next to the field", (price) => {
    open();
    type("Nombre", "Lectura");
    type("Precio (S/)", price);

    press("Guardar");

    expect(screen.getByText("Escribe un precio válido, por ejemplo 45.50.")).toBeTruthy();
    expect(field("Precio (S/)").getAttribute("aria-invalid")).toBe("true");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("shows the server error next to its field and stays open", async () => {
    mocks.create.mockResolvedValue({ ok: false, field: "abbreviation", error: "Usa 6 letras, sin tildes ni ñ." });
    open();
    type("Nombre", "Lectura");
    type("Precio (S/)", "40");

    press("Guardar");

    expect(await screen.findByText("Usa 6 letras, sin tildes ni ñ.")).toBeTruthy();
    expect(field("Abreviatura").getAttribute("aria-invalid")).toBe("true");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("editing", () => {
  it("starts from the current values, keeps the abbreviation and does not offer the billing type", () => {
    open(existing);

    expect(field("Nombre").value).toBe("Psicomotriz");
    expect(field("Precio (S/)").value).toBe("40.00");
    type("Nombre", "Motricidad");
    expect(field("Abreviatura").value).toBe("EstMot");
    expect(screen.queryByLabelText("Cómo se cobra")).toBeNull();
  });

  it("saves without confirmation when the price does not change", async () => {
    open(existing);
    type("Nombre", "Motricidad");

    press("Guardar");

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(mocks.update).toHaveBeenCalledWith({
      id: 7,
      data: { name: "Motricidad", categoryId: 2, abbreviation: "EstMot", priceCents: 4000, scope: null },
    });
  });

  it("AC-05: shows the old and new price and writes only on confirmation", async () => {
    open(existing);
    type("Precio (S/)", "45");

    press("Guardar");

    expect(screen.getByText("Antes: S/ 40.00")).toBeTruthy();
    expect(screen.getByText("Ahora: S/ 45.00")).toBeTruthy();
    expect(mocks.update).not.toHaveBeenCalled();

    press("Confirmar cambio");

    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
  });

  it("returns to the form without writing", () => {
    open(existing);
    type("Precio (S/)", "45");
    press("Guardar");

    press("Volver");

    expect(field("Precio (S/)").value).toBe("45");
    expect(mocks.update).not.toHaveBeenCalled();
  });
});

describe("price confirmation safety", () => {
  const confirm = () => {
    open(existing);
    type("Precio (S/)", "45");
    press("Guardar");
  };

  it("does not take the second click of a double click as the confirmation", () => {
    confirm();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar cambio" }), { detail: 2 });

    expect(mocks.update).not.toHaveBeenCalled();
    expect(screen.getByText("Ahora: S/ 45.00")).toBeTruthy();
  });

  it("moves the focus to the way back", async () => {
    confirm();

    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Volver" })));
  });

  it("announces the field errors", () => {
    open(existing);
    type("Precio (S/)", "abc");

    press("Guardar");

    expect(screen.getByRole("alert").textContent).toBe("Escribe un precio válido, por ejemplo 45.50.");
  });

  it("stays open on Escape while saving", () => {
    mocks.update.mockReturnValue(new Promise(() => {}));
    open(existing);
    type("Nombre", "Motricidad");
    press("Guardar");

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
