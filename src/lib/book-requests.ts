import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { bookRequestUsers, bookRequests } from "@/db/schema";
import type { BookRequest } from "@/lib/schemas";

/**
 * Records "I'd like this book". Guests always add one vote. A signed-in user adds a vote only the
 * first time, so one person can't push a book up the ranking by clicking repeatedly.
 */
export async function recordBookRequest(input: BookRequest, userId: string | null): Promise<void> {
  const db = getDb();
  // Subject is stored lower-cased so "Physics" and "physics" are the same request.
  const key = { board: input.board, classLevel: input.classLevel, subject: input.subject.toLowerCase(), medium: input.medium };
  const target = [bookRequests.board, bookRequests.classLevel, bookRequests.subject, bookRequests.medium];

  if (!userId) {
    await db
      .insert(bookRequests)
      .values(key)
      .onConflictDoUpdate({ target, set: { count: sql`${bookRequests.count} + 1`, updatedAt: sql`now()` } });
    return;
  }

  // Create the row with 0 votes (or touch it), then add this user's vote if it's new.
  const [request] = await db
    .insert(bookRequests)
    .values({ ...key, count: 0 })
    .onConflictDoUpdate({ target, set: { updatedAt: sql`now()` } })
    .returning({ id: bookRequests.id });

  const inserted = await db
    .insert(bookRequestUsers)
    .values({ requestId: request.id, userId })
    .onConflictDoNothing()
    .returning({ requestId: bookRequestUsers.requestId });

  if (inserted.length > 0) {
    await db.update(bookRequests).set({ count: sql`${bookRequests.count} + 1` }).where(eq(bookRequests.id, request.id));
  }
}

