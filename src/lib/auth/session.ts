import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { HttpError } from "@/lib/api/handler";
import { getAuth, type AppSession } from "./auth";
import { isAdmin } from "./permissions";

/** Deduplicated per request. Banned users count as signed out even if a stale session slipped through. */
export const getSession = cache(async (): Promise<AppSession | null> => {
  // headers() first: it defers this work to request time, so auth is never constructed during `next build`.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session && !session.user.banned ? session : null;
});

// Throwing variants: for Server Actions and Route Handlers (the error wrapper turns these into 401/403).
export async function requireUser(): Promise<AppSession> {
  const session = await getSession();
  if (!session) throw new HttpError(401, "Please sign in to continue.");
  return session;
}

export async function requireAdmin(): Promise<AppSession> {
  const session = await requireUser();
  if (!isAdmin(session.user.role)) throw new HttpError(403, "You don't have permission to do that.");
  return session;
}

// Redirecting variants: for pages and layouts.
export async function requirePageUser(next: string): Promise<AppSession> {
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return session;
}

export async function requirePageAdmin(next: string): Promise<AppSession> {
  const session = await requirePageUser(next);
  if (!isAdmin(session.user.role)) redirect("/");
  return session;
}
