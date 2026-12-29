import { LayoutDashboard, Users } from "lucide-react";
import { describe, expect, it } from "vitest";
import { NAV_ITEMS, type NavItem, UPCOMING_MODULES, visibleNavItems } from "@/lib/navigation";
import { ROLES } from "@/lib/roles";

const open: NavItem = { title: "Abierto", href: "/a", icon: LayoutDashboard };
const managed: NavItem = { title: "Gestión", href: "/b", icon: Users, permission: "users:manage" };
const last: NavItem = { title: "Último", href: "/c", icon: LayoutDashboard };
const items = [open, managed, last];

describe("visibleNavItems", () => {
  it.each(ROLES)("shows items without permission to %s", (role) => {
    expect(visibleNavItems(role, [open])).toEqual([open]);
  });

  it("hides users:manage items from user", () => {
    expect(visibleNavItems("user", items)).toEqual([open, last]);
  });

  it.each(["admin", "superadmin"] as const)("shows users:manage items to %s, keeping order", (role) => {
    expect(visibleNavItems(role, items)).toEqual([open, managed, last]);
  });

  it.each(["admin", "superadmin"] as const)("defaults to NAV_ITEMS for %s", (role) => {
    expect(visibleNavItems(role)).toEqual([...NAV_ITEMS]);
  });
});

describe("NAV_ITEMS (CA-52)", () => {
  it("has Inicio, Nueva atención, Pacientes, Usuarios, Agenda and Servicios, in that order", () => {
    expect(NAV_ITEMS.map(({ title, href, permission }) => ({ title, href, permission }))).toEqual([
      { title: "Inicio", href: "/dashboard", permission: undefined },
      { title: "Nueva atención", href: "/dashboard/attention/new", permission: "patients:manage" },
      { title: "Pacientes", href: "/dashboard/patients", permission: "patients:manage" },
      { title: "Usuarios", href: "/dashboard/users", permission: "users:manage" },
      { title: "Agenda", href: "/dashboard/agenda", permission: "agenda:read-all" },
      { title: "Servicios", href: "/dashboard/services", permission: "catalog:read" },
    ]);
  });

  it.each(["reception", "admin", "superadmin"] as const)("AC-13: shows Nueva atención to %s", (role) => {
    expect(visibleNavItems(role).map((item) => item.title)).toContain("Nueva atención");
  });

  it.each(["psychologist", "user"] as const)("AC-13: hides Nueva atención from %s", (role) => {
    expect(visibleNavItems(role).map((item) => item.title)).not.toContain("Nueva atención");
  });

  it.each(["reception", "admin", "superadmin"] as const)("AC-19: shows Pacientes as a link to %s", (role) => {
    expect(visibleNavItems(role)).toContainEqual(expect.objectContaining({ title: "Pacientes", href: "/dashboard/patients" }));
  });

  it.each(["psychologist", "user"] as const)("AC-19: hides Pacientes from %s", (role) => {
    expect(visibleNavItems(role).map((item) => item.title)).not.toContain("Pacientes");
  });

  it.each([
    ["user", ["Inicio"]],
    ["psychologist", ["Inicio"]],
    ["reception", ["Inicio", "Nueva atención", "Pacientes", "Agenda", "Servicios"]],
    ["admin", ["Inicio", "Nueva atención", "Pacientes", "Usuarios", "Agenda", "Servicios"]],
    ["superadmin", ["Inicio", "Nueva atención", "Pacientes", "Usuarios", "Agenda", "Servicios"]],
  ] as const)("shows %s only its items, in order", (role, titles) => {
    expect(visibleNavItems(role).map((item) => item.title)).toEqual(titles);
  });
});

describe("UPCOMING_MODULES (RN-08)", () => {
  it("lists the upcoming modules in order, without links", () => {
    expect(UPCOMING_MODULES.map((item) => item.title)).toEqual([
      "Psicólogos",
      "Pagos",
      "Campañas",
    ]);
    for (const item of UPCOMING_MODULES) {
      expect(item).not.toHaveProperty("href");
      expect(item.icon).toBeDefined();
    }
  });
});
