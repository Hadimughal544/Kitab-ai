"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { ROLES, REQUEST_STATUSES, bookRequests, books, session, user } from "@/db/schema";
import { defineAction } from "@/lib/actions";
import { HttpError } from "@/lib/api/handler";
import { checkUserManagement, type ManagedAction } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";
import { countAdmins } from "./queries";

const userId = z.string().min(1);
const bookId = z.number().int().positive();

/** Loads the target, applies the pure safeguards (no self-changes, never remove the last admin), then runs `apply`. */
async function manageUser(targetId: string, action: ManagedAction, apply: () => Promise<void>) {
  const { user: actor } = await requireAdmin();
  const [target] = await getDb().select({ id: user.id, role: user.role }).from(user).where(eq(user.id, targetId));
  if (!target) throw new HttpError(404, "That user no longer exists.");
  const reason = checkUserManagement(actor, target, action, await countAdmins());
  if (reason) throw new HttpError(400, reason);
  await apply();
  revalidatePath("/admin/users");
  revalidatePath("/admin");
}

export const setUserRole = defineAction(z.object({ userId, role: z.enum(ROLES) }), ({ userId: id, role }) =>
  manageUser(id, { type: "set-role", role }, async () => {
    await getDb().update(user).set({ role }).where(eq(user.id, id));
  }),
);

export const banUser = defineAction(z.object({ userId, reason: z.string().trim().max(200).optional() }), ({ userId: id, reason }) =>
  manageUser(id, { type: "ban" }, async () => {
    const db = getDb();
    await db.update(user).set({ banned: true, banReason: reason || null, banExpires: null }).where(eq(user.id, id));
    await db.delete(session).where(eq(session.userId, id)); // signs them out everywhere immediately
  }),
);

export const unbanUser = defineAction(z.object({ userId }), ({ userId: id }) =>
  manageUser(id, { type: "unban" }, async () => {
    await getDb().update(user).set({ banned: false, banReason: null, banExpires: null }).where(eq(user.id, id));
  }),
);

export const deleteUser = defineAction(z.object({ userId }), ({ userId: id }) =>
  manageUser(id, { type: "delete" }, async () => {
    await getDb().delete(user).where(eq(user.id, id)); // sessions, accounts, profile and history cascade
  }),
);

function refreshBooks() {
  updateTag("catalog"); // the student book picker is cached under this tag
  revalidatePath("/admin/books");
  revalidatePath("/admin");
}

export const setBookPublished = defineAction(z.object({ bookId, published: z.boolean() }), async ({ bookId: id, published }) => {
  await requireAdmin();
  await getDb().update(books).set({ published }).where(eq(books.id, id));
  refreshBooks();
});

export const renameBook = defineAction(z.object({ bookId, title: z.string().trim().min(2, "Enter a title.").max(120) }), async ({ bookId: id, title }) => {
  await requireAdmin();
  await getDb().update(books).set({ title }).where(eq(books.id, id));
  refreshBooks();
});

export const deleteBook = defineAction(z.object({ bookId }), async ({ bookId: id }) => {
  await requireAdmin();
  // Chunks, cached answers and students' history for this book are removed by cascade.
  await getDb().delete(books).where(eq(books.id, id));
  refreshBooks();
});

export const setRequestStatus = defineAction(z.object({ requestId: z.number().int().positive(), status: z.enum(REQUEST_STATUSES) }), async ({ requestId, status }) => {
  await requireAdmin();
  await getDb().update(bookRequests).set({ status }).where(eq(bookRequests.id, requestId));
  revalidatePath("/admin/requests");
  revalidatePath("/admin");
});
