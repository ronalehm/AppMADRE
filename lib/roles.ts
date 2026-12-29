// Ordered from lowest to highest rank.
export const ROLES = ["user", "psychologist", "reception", "admin", "superadmin"] as const;

export type Role = (typeof ROLES)[number];

export type Permission =
  | "dashboard:view"
  | "users:manage"
  | "patients:manage"
  | "catalog:manage"
  | "catalog:read"
  | "availability:submit-own"
  | "availability:submit-any"
  | "agenda:read-own"
  | "agenda:read-all"
  | "payments:collect"
  | "payments:validate"
  | "attendance:record-own"
  | "attendance:record"
  | "exceptions:request"
  | "exceptions:authorize";

export const ROLE_LABELS: Record<Role, string> = {
  user: "Usuario",
  psychologist: "Psicólogo",
  reception: "Recepción",
  admin: "Administrador",
  superadmin: "Superadmin",
};

const STAFF: readonly Role[] = ["reception", "admin", "superadmin"];
const ADMINS: readonly Role[] = ["admin", "superadmin"];

export const PERMISSIONS: Record<Permission, readonly Role[]> = {
  "dashboard:view": ROLES,
  "users:manage": ADMINS,
  "patients:manage": STAFF,
  "catalog:manage": ADMINS,
  "catalog:read": STAFF,
  "availability:submit-own": ["psychologist"],
  "availability:submit-any": STAFF,
  "agenda:read-own": ["psychologist"],
  "agenda:read-all": STAFF,
  "payments:collect": STAFF,
  "payments:validate": STAFF,
  "attendance:record-own": ["psychologist"],
  "attendance:record": STAFF,
  "exceptions:request": STAFF,
  "exceptions:authorize": ADMINS,
};

// Added to a staff row marked as also working as a psychologist.
const PSYCHOLOGIST_MARK_PERMISSIONS: readonly Permission[] = [
  "agenda:read-own",
  "availability:submit-own",
  "attendance:record-own",
];

export function parseRole(value: unknown): Role | null {
  return (ROLES as readonly unknown[]).includes(value) ? (value as Role) : null;
}

export function can(role: Role | null, permission: Permission, isPsychologist = false): boolean {
  if (role === null) {
    return false;
  }
  return (
    PERMISSIONS[permission].includes(role) ||
    (isPsychologist && STAFF.includes(role) && PSYCHOLOGIST_MARK_PERMISSIONS.includes(permission))
  );
}

export function canManageRole(actor: Role, target: Role): boolean {
  return ROLES.indexOf(actor) > ROLES.indexOf(target);
}
