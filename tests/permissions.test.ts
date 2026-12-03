import { describe, expect, it } from "vitest";
import { checkUserManagement } from "@/lib/auth/permissions";
import { safeNext } from "@/lib/auth/redirect";

const admin = { id: "a1", role: "admin" };
const other = { id: "u2", role: "user" };

describe("checkUserManagement", () => {
  it("allows an admin to change another user", () => {
    expect(checkUserManagement(admin, other, { type: "ban" }, 2)).toBeNull();
    expect(checkUserManagement(admin, other, { type: "unban" }, 2)).toBeNull();
    expect(checkUserManagement(admin, other, { type: "set-role", role: "admin" }, 2)).toBeNull();
  });
  it("rejects actors with no role", () => {
    expect(checkUserManagement({ id: "x", role: null }, other, { type: "ban" }, 2)).toMatch(/Only admins/);
  });
  it("rejects non-admin actors", () => {
    expect(checkUserManagement({ id: "u3", role: "user" }, other, { type: "delete" }, 2)).toMatch(/Only admins/);
  });
  it("blocks every action on yourself", () => {
    for (const action of [{ type: "ban" }, { type: "delete" }, { type: "set-role", role: "user" }] as const) {
      expect(checkUserManagement(admin, admin, action, 3)).toMatch(/your own account/);
    }
  });
  it("blocks removing the last admin", () => {
    const lastAdmin = { id: "a2", role: "admin" };
    expect(checkUserManagement(admin, lastAdmin, { type: "delete" }, 1)).toMatch(/At least one admin/);
    expect(checkUserManagement(admin, lastAdmin, { type: "set-role", role: "user" }, 1)).toMatch(/At least one admin/);
    expect(checkUserManagement(admin, lastAdmin, { type: "delete" }, 2)).toBeNull();
  });
});

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/account/history?x=1")).toBe("/account/history?x=1");
  });
  it("rejects external and malformed targets", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", null, undefined]) {
      expect(safeNext(bad as string | null)).toBe("/");
    }
  });
});
