import type { Role } from "@/db/schema";

export type Actor = { id: string; role?: string | null };
export type ManagedAction = { type: "set-role"; role: Role } | { type: "ban" } | { type: "unban" } | { type: "delete" };
export type Target = { id: string; role: string };

export const isAdmin = (role: string | null | undefined): boolean => role === "admin";

/**
 * Rules for an admin changing another account. Returns a human-readable reason when the change
 * must be refused, or null when allowed. Pure, so the safeguards are unit-tested.
 */
export function checkUserManagement(actor: Actor, target: Target, action: ManagedAction, adminCount: number): string | null {
  if (!isAdmin(actor.role)) return "Only admins can manage users.";
  if (actor.id === target.id) return "You can't change your own account here. Ask another admin.";

  const removesAdmin = action.type === "delete" || action.type === "ban" || (action.type === "set-role" && action.role !== "admin");
  if (isAdmin(target.role) && removesAdmin && adminCount <= 1) return "At least one admin must remain.";
  return null;
}
