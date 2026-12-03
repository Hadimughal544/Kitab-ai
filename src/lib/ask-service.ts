import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { answerCache, books, history, questions } from "@/db/schema";
import { HttpError } from "@/lib/api/handler";
import { cacheKey } from "@/lib/hash";
import { consumeQuota } from "@/lib/rate-limit";
import type { Identity } from "@/lib/identity";
import { answerQuestion, type AskResult } from "@/lib/rag/ask";
import type { AskRequest, AskResponse } from "@/lib/schemas";

/** The §7.2 pipeline: limit → book → cache → answer → store. Logging is returned for the caller to run after the response. */
export async function processAsk(
  input: AskRequest,
  identity: Identity,
): Promise<{ response: AskResponse; log: () => Promise<void> }> {
  const started = Date.now();
  const db = getDb();

  const quota = await consumeQuota(identity.key, identity.limit);
  if (!quota.allowed) {
    throw new HttpError(429, "You've reached today's question limit. Please come back tomorrow.", { remaining: 0 });
  }

  const [book] = await db.select().from(books).where(eq(books.id, input.bookId));
  if (!book || book.status !== "ready" || !book.published) throw new HttpError(404, "That book isn't available.");

  const key = cacheKey(input.bookId, input.question, input.mode, input.language);
  const [hit] = await db.select().from(answerCache).where(eq(answerCache.key, key));

  let result: AskResult;
  let cached = false;
  if (hit) {
    cached = true;
    result = { outcome: "in_book", answer: hit.answer, sources: hit.sources, provider: hit.provider };
    await db.update(answerCache).set({ hits: sql`${answerCache.hits} + 1` }).where(eq(answerCache.key, key));
  } else {
    result = await answerQuestion({
      bookId: book.id,
      book: { title: book.title, classLevel: book.classLevel, subject: book.subject, board: book.board },
      question: input.question,
      mode: input.mode,
      language: input.language,
      allowGeneral: input.allowGeneral,
    });
    // Only grounded answers are cached; general answers aren't tied to the book.
    if (result.outcome === "in_book" && result.provider) {
      await db
        .insert(answerCache)
        .values({ key, bookId: book.id, question: input.question, answer: result.answer, sources: result.sources, provider: result.provider })
        .onConflictDoNothing();
    }
  }

  // Saved synchronously (not after the response) so the client gets an id it can bookmark.
  let historyId: number | null = null;
  if (identity.userId) {
    const [row] = await db
      .insert(history)
      .values({
        userId: identity.userId,
        bookId: book.id,
        question: input.question,
        answer: result.answer,
        outcome: result.outcome,
        sources: result.sources,
        mode: input.mode,
        language: input.language,
      })
      .returning({ id: history.id });
    historyId = row.id;
  }

  const latencyMs = Date.now() - started;
  return {
    response: { ...result, cached, remaining: quota.remaining, historyId },
    log: async () => {
      await db.insert(questions).values({
        bookId: book.id,
        question: input.question,
        outcome: result.outcome,
        provider: result.provider,
        cached: cached ? 1 : 0,
        latencyMs,
      });
    },
  };
}
