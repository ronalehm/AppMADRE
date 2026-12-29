import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogHistorySheet } from "./CatalogHistorySheet";

const actions = vi.hoisted(() => ({ history: vi.fn() }));

vi.mock("../actions/catalog.actions", () => ({ getCatalogHistoryAction: actions.history }));

const change = (id: number, actor: string, action: string, fields: object[] = []) => ({
  id,
  at: "2026-07-15T03:30:00.000Z",
  actor,
  action,
  fields,
});

const target = { entity: "service" as const, id: 7, name: "Psicomotriz" };
const open = (onOpenChange = vi.fn()) =>
  render(<CatalogHistorySheet open onOpenChange={onOpenChange} target={target} />);

// Braces matter: Vitest would call a returned mock as a cleanup.
beforeEach(() => {
  actions.history.mockReset();
});
afterEach(cleanup);

describe("CatalogHistorySheet", () => {
  it("AC-09: shows both changes in the order received, in plain words and Lima time", async () => {
    actions.history.mockResolvedValue({
      ok: true,
      changes: [
        change(2, "Ana Ríos", "update", [{ label: "Precio", before: "S/ 40.00", after: "S/ 45.00" }]),
        change(1, "Sistema", "create", [{ label: "Nombre", before: null, after: "Psicomotriz" }]),
      ],
    });

    open();

    const [latest, first] = await screen.findAllByRole("article");
    expect(actions.history).toHaveBeenCalledWith({ entity: "service", id: 7 });
    expect(screen.getByRole("dialog", { name: "Historial de Psicomotriz" })).toBeTruthy();
    expect(within(latest).getByText("Editó")).toBeTruthy();
    expect(within(latest).getByText("Ana Ríos")).toBeTruthy();
    // 03:30 UTC is 22:30 of the previous day in Lima.
    expect(latest.querySelector("time")!.textContent).toMatch(/14.*10:30/);
    expect(latest.textContent).toContain("Antes: S/ 40.00");
    expect(latest.textContent).toContain("Ahora: S/ 45.00");
    expect(within(first).getByText("Creó")).toBeTruthy();
    expect(first.textContent).toContain("Antes: —");
  });

  it.each([
    ["activate", "Activó"],
    ["deactivate", "Desactivó"],
  ])("says %s as %s", async (action, words) => {
    actions.history.mockResolvedValue({ ok: true, changes: [change(1, "Ana", action)] });

    open();

    expect(await screen.findByText(words)).toBeTruthy();
  });

  it("says when there are no changes", async () => {
    actions.history.mockResolvedValue({ ok: true, changes: [] });

    open();

    expect(await screen.findByText("Todavía no hay cambios registrados.")).toBeTruthy();
  });

  it.each([
    ["a refusal", () => actions.history.mockResolvedValue({ ok: false, error: "No se pudo." })],
    ["a lost connection", () => actions.history.mockRejectedValue(new Error("offline"))],
  ])("shows the error of %s", async (_name, fail) => {
    fail();

    open();

    expect((await screen.findByRole("alert")).textContent).toMatch(/No se pudo/);
  });

  it("can be closed", () => {
    actions.history.mockReturnValue(new Promise(() => {}));
    const onOpenChange = vi.fn();
    open(onOpenChange);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(onOpenChange.mock.calls[0][0]).toBe(false);
  });

  it("asks for nothing while closed", () => {
    render(<CatalogHistorySheet open={false} onOpenChange={vi.fn()} />);

    expect(actions.history).not.toHaveBeenCalled();
  });
});

describe("CatalogHistorySheet between records", () => {
  const sheet = (id: number, shown = true) => (
    <CatalogHistorySheet open={shown} onOpenChange={vi.fn()} target={{ entity: "service", id, name: "X" }} />
  );

  it("says so when a saved change left every shown value as it was", async () => {
    actions.history.mockResolvedValue({ ok: true, changes: [change(1, "Ana", "update")] });

    render(sheet(7));

    expect(await screen.findByText("Sin cambios en los datos.")).toBeTruthy();
  });

  it("ignores a late answer for the record that is no longer shown", async () => {
    let answerFirst!: (value: unknown) => void;
    actions.history
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce({ ok: true, changes: [change(2, "Segunda", "create")] });
    const view = render(sheet(7));

    view.rerender(sheet(8));
    await screen.findByText("Segunda");
    await act(async () => answerFirst({ ok: true, changes: [change(1, "Primera", "create")] }));

    expect(screen.queryByText("Primera")).toBeNull();
  });

  it("asks again each time it is opened", async () => {
    actions.history.mockResolvedValue({ ok: true, changes: [] });
    const view = render(sheet(7));
    await screen.findByText("Todavía no hay cambios registrados.");

    view.rerender(sheet(7, false));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    view.rerender(sheet(7));

    await waitFor(() => expect(actions.history).toHaveBeenCalledTimes(2));
  });
});
