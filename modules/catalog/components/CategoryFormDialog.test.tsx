import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), rename: vi.fn() }));

vi.mock("../actions/catalog.actions", () => ({
  createCategoryAction: mocks.create,
  renameCategoryAction: mocks.rename,
}));

import { CategoryFormDialog } from "./CategoryFormDialog";

const onOpenChange = vi.fn();
const onSaved = vi.fn();
const name = () => screen.getByLabelText("Nombre") as HTMLInputElement;
const abbreviation = () => screen.getByLabelText("Abreviatura") as HTMLInputElement;
const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockResolvedValue({ ok: true });
  mocks.rename.mockResolvedValue({ ok: true });
});

afterEach(cleanup);

describe("CategoryFormDialog", () => {
  it("creates a category and closes", async () => {
    render(<CategoryFormDialog open onOpenChange={onOpenChange} onSaved={onSaved} />);
    fireEvent.change(name(), { target: { value: "Nueva" } });

    save();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(mocks.create).toHaveBeenCalledWith({ name: "Nueva", abbreviation: "Nue" });
    expect(onSaved).toHaveBeenCalledWith("Nueva");
  });

  it("AC-04: proposes three letters from the name until others are written", () => {
    render(<CategoryFormDialog open onOpenChange={onOpenChange} />);
    fireEvent.change(name(), { target: { value: "Estimulación" } });
    expect(abbreviation().value).toBe("Est");

    fireEvent.change(abbreviation(), { target: { value: "abc" } });
    fireEvent.change(name(), { target: { value: "Otra" } });

    expect(abbreviation().value).toBe("abc");
  });

  it("renames an existing category, keeping its abbreviation", async () => {
    render(
      <CategoryFormDialog
        open
        onOpenChange={onOpenChange}
        category={{ id: 3, name: "Vieja", abbreviation: "Vie", code: "003-Vie" }}
      />,
    );
    expect(name().value).toBe("Vieja");
    fireEvent.change(name(), { target: { value: "Otra" } });
    expect(abbreviation().value).toBe("Vie");

    save();

    await waitFor(() => expect(mocks.rename).toHaveBeenCalledWith({ id: 3, data: { name: "Otra", abbreviation: "Vie" } }));
  });

  it("stays open on Escape while saving", () => {
    mocks.create.mockReturnValue(new Promise(() => {}));
    render(<CategoryFormDialog open onOpenChange={onOpenChange} />);
    fireEvent.change(name(), { target: { value: "Nueva" } });
    save();

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("AC-03: shows the abbreviation error next to its field", async () => {
    mocks.create.mockResolvedValue({ ok: false, field: "abbreviation", error: "Usa 3 letras, sin tildes ni ñ." });
    render(<CategoryFormDialog open onOpenChange={onOpenChange} />);
    fireEvent.change(name(), { target: { value: "Yo" } });

    save();

    expect(await screen.findByText("Usa 3 letras, sin tildes ni ñ.")).toBeTruthy();
    expect(abbreviation().getAttribute("aria-invalid")).toBe("true");
    expect(name().getAttribute("aria-invalid")).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("AC-04: shows the server error next to the name and stays open", async () => {
    mocks.create.mockResolvedValue({ ok: false, field: "name", error: "Ya existe una categoría con ese nombre." });
    render(<CategoryFormDialog open onOpenChange={onOpenChange} />);
    fireEvent.change(name(), { target: { value: "estimulacion" } });

    save();

    expect(await screen.findByText("Ya existe una categoría con ese nombre.")).toBeTruthy();
    expect(name().getAttribute("aria-invalid")).toBe("true");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
