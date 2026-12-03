"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { BOARD_IDS, history, profiles, user } from "@/db/schema";
import { HttpError } from "@/lib/api/handler";
import { defineAction } from "@/lib/actions";
import { isAdmin } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/session";
import { ANSWER_MODES, LANGUAGES } from "@/lib/rag/prompt";

const preferencesSchema = z.object({
  mode: z.enum(ANSWER_MODES),
  language: z.enum(LANGUAGES),
  allowGeneral: z.boolean(),
  // Omitted by the chat (which only changes answer options); sent by the profile page.
  board: z.enum(BOARD_IDS).nullable().optional(),
  classLevel: z.number().int().min(1).max(12).nullable().optional(),
});

export const savePreferences = defineAction(preferencesSchema, async (input) => {
  const { user: me } = await requireUser();
  const values = { mode: input.mode, language: input.language, allowGeneral: input.allowGeneral };
  const extra = {
    ...(input.board !== undefined && { board: input.board }),
    ...(input.classLevel !== undefined && { classLevel: input.classLevel }),
  };
  await getDb()
    .insert(profiles)
    .values({ userId: me.id, ...values, ...extra })
    .onConflictDoUpdate({ target: profiles.userId, set: { ...values, ...extra } });
  revalidatePath("/account");
});

export const toggleSaved = defineAction(z.object({ historyId: z.number().int().positive(), saved: z.boolean() }), async ({ historyId, saved }) => {
  const { user: me } = await requireUser();
  // The userId condition is the ownership check: someone else's id simply matches no row.
  const updated = await getDb()
    .update(history)
    .set({ savedAt: saved ? new Date() : null })
    .where(and(eq(history.id, historyId), eq(history.userId, me.id)))
    .returning({ id: history.id });
  if (updated.length === 0) throw new HttpError(404, "That answer wasn't found.");
  revalidatePath("/account/history");
  revalidatePath("/account/saved");
});

export const deleteHistoryItem = defineAction(z.object({ historyId: z.number().int().positive() }), async ({ historyId }) => {
  const { user: me } = await requireUser();
  await getDb().delete(history).where(and(eq(history.id, historyId), eq(history.userId, me.id)));
  revalidatePath("/account/history");
  revalidatePath("/account/saved");
});

/** Saved answers are kept: "clear" only removes what the student never bookmarked. */
export const clearUnsavedHistory = defineAction(z.object({}), async () => {
  const { user: me } = await requireUser();
  await getDb().delete(history).where(and(eq(history.userId, me.id), isNull(history.savedAt)));
  revalidatePath("/account/history");
});

export const deleteMyAccount = defineAction(z.object({ email: z.string().trim().toLowerCase() }), async ({ email }) => {
  const { user: me } = await requireUser();
  if (isAdmin(me.role)) throw new HttpError(400, "Admin accounts can't be deleted here. Ask another admin to change your role first.");
  if (email !== me.email.toLowerCase()) throw new HttpError(400, "That email doesn't match your account.");
  // Sessions, accounts, profile, history and request votes all cascade from the user row.
  await getDb().delete(user).where(eq(user.id, me.id));
});
