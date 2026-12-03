import { and, count, desc, eq, isNotNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { account, bookRequestUsers, bookRequests, books, history, profiles } from "@/db/schema";
import { DEFAULT_PREFERENCES, type Preferences } from "@/hooks/use-preferences";
import type { Board } from "@/db/schema";
import type { CachedSource } from "@/db/schema";

// Every function takes the userId of the signed-in user and filters on it, so one account can never read another's rows.

export type Profile = Preferences & { board: Board | null; classLevel: number | null };

export async function getProfile(userId: string): Promise<Profile> {
  const [row] = await getDb().select().from(profiles).where(eq(profiles.userId, userId));
  if (!row) return { ...DEFAULT_PREFERENCES, board: null, classLevel: null };
  return { mode: row.mode, language: row.language, allowGeneral: row.allowGeneral, board: row.board, classLevel: row.classLevel };
}

export async function hasPassword(userId: string): Promise<boolean> {
  const rows = await getDb()
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "credential")));
  return rows.length > 0;
}

export type HistoryRow = {
  id: number;
  bookId: number;
  bookTitle: string;
  question: string;
  answer: string;
  outcome: "in_book" | "general" | "not_found";
  sources: CachedSource[];
  savedAt: string | null;
  createdAt: string;
};

export const HISTORY_PAGE_SIZE = 15;

type HistoryFilter = { bookId?: number; savedOnly?: boolean; page?: number };

export async function listHistory(userId: string, { bookId, savedOnly = false, page = 1 }: HistoryFilter = {}) {
  const where = and(
    eq(history.userId, userId),
    bookId ? eq(history.bookId, bookId) : undefined,
    savedOnly ? isNotNull(history.savedAt) : undefined,
  );
  const db = getDb();
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: history.id,
        bookId: history.bookId,
        bookTitle: books.title,
        question: history.question,
        answer: history.answer,
        outcome: history.outcome,
        sources: history.sources,
        savedAt: history.savedAt,
        createdAt: history.createdAt,
      })
      .from(history)
      .innerJoin(books, eq(books.id, history.bookId))
      .where(where)
      .orderBy(savedOnly ? desc(history.savedAt) : desc(history.createdAt))
      .limit(HISTORY_PAGE_SIZE)
      .offset((Math.max(1, page) - 1) * HISTORY_PAGE_SIZE),
    db.select({ total: count() }).from(history).where(where),
  ]);

  const items: HistoryRow[] = rows.map((r) => ({
    ...r,
    savedAt: r.savedAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  }));
  return { items, total, pages: Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE)) };
}

/** Books the user has history with, for the filter dropdown. */
export async function listHistoryBooks(userId: string) {
  return getDb()
    .selectDistinct({ id: books.id, title: books.title })
    .from(history)
    .innerJoin(books, eq(books.id, history.bookId))
    .where(eq(history.userId, userId))
    .orderBy(books.title);
}

export type MyRequest = {
  id: number;
  board: Board;
  classLevel: number;
  subject: string;
  medium: "english" | "urdu";
  status: "open" | "fulfilled" | "dismissed";
  requestedAt: string;
  availableBookId: number | null;
};

export async function listMyRequests(userId: string): Promise<MyRequest[]> {
  // Explicit aliases: Drizzle drops table qualifiers inside single-table subqueries, which would make a
  // correlated match like `board = board` always true.
  const availableBookId = sql<number | null>`(
    select b.id from books b
    where b.board = ${bookRequests.board}
      and b.class_level = ${bookRequests.classLevel}
      and b.medium = ${bookRequests.medium}
      and lower(b.subject) = ${bookRequests.subject}
      and b.status = 'ready' and b.published
    limit 1
  )`;

  const rows = await getDb()
    .select({
      id: bookRequests.id,
      board: bookRequests.board,
      classLevel: bookRequests.classLevel,
      subject: bookRequests.subject,
      medium: bookRequests.medium,
      status: bookRequests.status,
      requestedAt: bookRequestUsers.createdAt,
      availableBookId,
    })
    .from(bookRequestUsers)
    .innerJoin(bookRequests, eq(bookRequests.id, bookRequestUsers.requestId))
    .where(eq(bookRequestUsers.userId, userId))
    .orderBy(desc(bookRequestUsers.createdAt));

  return rows.map((r) => ({ ...r, requestedAt: r.requestedAt.toISOString() }));
}
