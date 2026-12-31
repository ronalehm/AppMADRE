import {
  Briefcase,
  CalendarClock,
  CalendarDays,
  ClipboardPlus,
  Contact,
  CreditCard,
  LayoutDashboard,
  type LucideIcon,
  Megaphone,
  Stethoscope,
  Users,
} from "lucide-react";
import { can, type Permission, type Role } from "@/lib/roles";

export const APP_NAME = "MADRE";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  permission?: Permission;
};

export const NAV_ITEMS: readonly NavItem[] = [
  { title: "Inicio", href: "/dashboard", icon: LayoutDashboard },
  { title: "Nueva atención", href: "/dashboard/attention/new", icon: ClipboardPlus, permission: "patients:manage" },
  { title: "Pacientes", href: "/dashboard/patients", icon: Contact, permission: "patients:manage" },
  { title: "Usuarios", href: "/dashboard/users", icon: Users, permission: "users:manage" },
  { title: "Agenda", href: "/dashboard/agenda", icon: CalendarDays, permission: "agenda:read-all" },
  { title: "Servicios", href: "/dashboard/services", icon: Briefcase, permission: "catalog:read" },
  { title: "Mi horario", href: "/dashboard/availability", icon: CalendarClock, permission: "availability:submit-own" },
  { title: "Disponibilidad", href: "/dashboard/availability", icon: CalendarClock, permission: "availability:submit-any" },
];

// Modules not built yet: shown as "Pronto" in the menu, deliberately without href (RN-08).
export const UPCOMING_MODULES: readonly Pick<NavItem, "title" | "icon">[] = [
  { title: "Psicólogos", icon: Stethoscope },
  { title: "Pagos", icon: CreditCard },
  { title: "Campañas", icon: Megaphone },
];

// UI filter only, not access control: every route checks its permission on the server (D14).
export function visibleNavItems(role: Role, items: readonly NavItem[] = NAV_ITEMS): NavItem[] {
  return items.filter((item) => !item.permission || can(role, item.permission));
}
