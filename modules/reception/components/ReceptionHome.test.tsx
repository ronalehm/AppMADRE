import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { ReceptionHome } from "./ReceptionHome";

afterEach(cleanup);

describe("ReceptionHome", () => {
  it("AC-21: with canManagePatients shows both links, 44 px high", () => {
    render(<ReceptionHome canManagePatients={true} />);
    const newAttention = screen.getByRole("link", { name: "Nueva atención" });
    const patients = screen.getByRole("link", { name: "Pacientes" });

    expect(newAttention.getAttribute("href")).toBe("/dashboard/attention/new");
    expect(patients.getAttribute("href")).toBe("/dashboard/patients");
    for (const link of [newAttention, patients]) expect(link.classList).toContain("h-11");
  });

  it("AC-22: without canManagePatients shows no links and keeps Datos de prueba and Por hacer", () => {
    render(<ReceptionHome canManagePatients={false} />);

    expect(screen.queryByRole("link", { name: "Nueva atención" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Pacientes" })).toBeNull();
    expect(screen.getByText("Datos de prueba")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Por hacer" })).toBeTruthy();
  });
});
