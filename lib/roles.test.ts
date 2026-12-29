import { describe, expect, it } from "vitest";
import {
  can,
  canManageRole,
  parseRole,
  PERMISSIONS,
  ROLE_LABELS,
  ROLES,
  type Permission,
  type Role,
} from "./roles";

const ALL_ROLES = ["user", "psychologist", "reception", "admin", "superadmin"] as const;

// Access matrix of the spec: the roles granted each permission by role alone.
const STAFF: readonly Role[] = ["reception", "admin", "superadmin"];
const ADMINS: readonly Role[] = ["admin", "superadmin"];
const MATRIX: Record<Permission, readonly Role[]> = {
  "dashboard:view": ALL_ROLES,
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
const PERMISSION_NAMES = Object.keys(MATRIX) as Permission[];
const MARK_PERMISSIONS: readonly Permission[] = [
  "agenda:read-own",
  "availability:submit-own",
  "attendance:record-own",
];

const pairs = (roles: readonly (Role | null)[]) =>
  roles.flatMap((role) => PERMISSION_NAMES.map((permission) => [role, permission] as const));

describe("roles", () => {
  it("lists the five roles from lowest to highest rank", () => {
    expect(ROLES).toEqual(ALL_ROLES);
  });

  it("labels every role", () => {
    expect(ROLE_LABELS).toEqual({
      user: "Usuario",
      psychologist: "Psicólogo",
      reception: "Recepción",
      admin: "Administrador",
      superadmin: "Superadmin",
    });
  });
});

describe("parseRole", () => {
  it.each(ALL_ROLES)("returns %s", (role) => {
    expect(parseRole(role)).toBe(role);
  });

  it.each([null, undefined, "", "owner", "Admin", " admin", "recepcion", 1, {}, ["admin"]])(
    "returns null for %j",
    (value) => {
      expect(parseRole(value)).toBeNull();
    },
  );
});

describe("can", () => {
  it("AC-01: defines exactly the permissions of the matrix", () => {
    expect(Object.keys(PERMISSIONS).sort()).toEqual([...PERMISSION_NAMES].sort());
  });

  it.each(pairs(ALL_ROLES))("AC-01: %s / %s follows the matrix", (role, permission) => {
    const expected = MATRIX[permission].includes(role!);
    expect(can(role, permission)).toBe(expected);
    expect(can(role, permission, false)).toBe(expected);
  });

  it.each(pairs([null]))("grants nothing to %s / %s, marked or not", (role, permission) => {
    expect(can(role, permission)).toBe(false);
    expect(can(role, permission, true)).toBe(false);
  });

  it.each(["users:manage", "patients:manage", "payments:collect", "agenda:read-all"] as const)(
    "AC-02: a psychologist cannot %s",
    (permission) => {
      expect(can("psychologist", permission)).toBe(false);
    },
  );

  it.each(["users:manage", "catalog:manage", "exceptions:authorize"] as const)(
    "AC-03: reception cannot %s",
    (permission) => {
      expect(can("reception", permission)).toBe(false);
    },
  );

  it.each(pairs(STAFF))("AC-09: marked %s / %s adds only the psychologist permissions", (role, permission) => {
    const expected = MATRIX[permission].includes(role!) || MARK_PERMISSIONS.includes(permission);
    expect(can(role, permission, true)).toBe(expected);
  });

  it("AC-09: a marked admin submits its availability and keeps users:manage", () => {
    expect(can("admin", "availability:submit-own", true)).toBe(true);
    expect(can("admin", "users:manage", true)).toBe(true);
  });

  it.each(pairs(["user"]))("AC-10: the mark grants nothing to %s / %s", (role, permission) => {
    expect(can(role, permission, true)).toBe(permission === "dashboard:view");
  });

  it.each(pairs(["psychologist"]))("the mark changes nothing for %s / %s", (role, permission) => {
    expect(can(role, permission, true)).toBe(can(role, permission));
  });
});

describe("canManageRole", () => {
  it.each(ALL_ROLES.flatMap((actor) => ALL_ROLES.map((target) => [actor, target] as const)))(
    "%s over %s follows the rank",
    (actor, target) => {
      expect(canManageRole(actor, target)).toBe(ALL_ROLES.indexOf(actor) > ALL_ROLES.indexOf(target));
    },
  );
});
