import { and, asc, count, desc, eq, gte, ilike, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { bookRequests, books, chunks, questions, session, user } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { fillDays, likePattern, percent, type DailyRow } from "./analytics-shape";

// Every function re-checks the caller is an admin. The /admin layout also gates the pages, but a query
// must never rely on its caller having done so.

export const USERS_PAGE_SIZE = 20;
export const USER_SORTS = ["name", "email", "role", "createdAt"] as const;
export type UserSort = (typeof USER_SORTS)[number];
export type UsersQuery = { q?: string; role?: "user" | "admin"; sort: UserSort; dir: "asc" | "desc"; page: number };

const SORT_COLUMNS = { name: user.name, email: user.email, role: user.role, createdAt: user.createdAt } as const;

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  banned: boolean;
  banReason: string | null;
  createdAt: string;
};

export async function listUsers({ q, role, sort, dir, page }: UsersQuery) {
  await requireAdmin();
  const pattern = q ? likePattern(q) : null;
  const where = and(pattern ? or(ilike(user.name, pattern), ilike(user.email, pattern)) : undefined, role ? eq(user.role, role) : undefined);
  const order = dir === "asc" ? asc(SORT_COLUMNS[sort]) : desc(SORT_COLUMNS[sort]);
  const db = getDb();

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ id: user.id, name: user.name, email: user.email, role: user.role, banned: user.banned, banReason: user.banReason, createdAt: user.createdAt })
      .from(user)
      .where(where)
      .orderBy(order, asc(user.id)) // id as a tiebreaker keeps pages stable
      .limit(USERS_PAGE_SIZE)
      .offset((Math.max(1, page) - 1) * USERS_PAGE_SIZE),
    db.select({ total: count() }).from(user).where(where),
  ]);

  const items: AdminUserRow[] = rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  return { items, total, pages: Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)) };
}

export async function countAdmins(): Promise<number> {
  const [{ n }] = await getDb().select({ n: count() }).from(user).where(eq(user.role, "admin"));
  return n;
}

export type AdminBookRow = {
  id: number;
  title: string;
  subject: string;
  board: string;
  classLevel: number;
  medium: string;
  status: string;
  published: boolean;
  chunkCount: number;
  createdAt: string;
};

export async function listBooks(): Promise<AdminBookRow[]> {
  await requireAdmin();
  const rows = await getDb()
    .select({
      id: books.id,
      title: books.title,
      subject: books.subject,
      board: books.board,
      classLevel: books.classLevel,
      medium: books.medium,
      status: books.status,
      published: books.published,
      createdAt: books.createdAt,
      chunkCount: count(chunks.id),
    })
    .from(books)
    .leftJoin(chunks, eq(chunks.bookId, books.id))
    .groupBy(books.id)
    .orderBy(books.board, books.classLevel, books.subject);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

export type AdminRequestRow = {
  id: number;
  board: string;
  classLevel: number;
  subject: string;
  medium: string;
  count: number;
  status: "open" | "fulfilled" | "dismissed";
  updatedAt: string;
  availableBookId: number | null;
};

export async function listRequests(status?: AdminRequestRow["status"]): Promise<AdminRequestRow[]> {
  await requireAdmin();
  // Explicit aliases for the correlated match; see listMyRequests for why.
  const availableBookId = sql<number | null>`(
    select b.id from books b
    where b.board = ${bookRequests.board} and b.class_level = ${bookRequests.classLevel}
      and b.medium = ${bookRequests.medium} and lower(b.subject) = ${bookRequests.subject}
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
      count: bookRequests.count,
      status: bookRequests.status,
      updatedAt: bookRequests.updatedAt,
      availableBookId,
    })
    .from(bookRequests)
    .where(status ? eq(bookRequests.status, status) : undefined)
    .orderBy(desc(bookRequests.count), desc(bookRequests.updatedAt));
  return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }));
}

export async function getOverview() {
  await requireAdmin();
  const db = getDb();
  const week = sql`now() - interval '7 days'`;
  const [[users], [readyBooks], [asked], [notFound], latestUsers, topRequests] = await Promise.all([
    db.select({ n: count() }).from(user),
    db.select({ n: count() }).from(books).where(eq(books.status, "ready")),
    db.select({ n: count() }).from(questions).where(gte(questions.createdAt, week)),
    db.select({ n: count() }).from(questions).where(and(gte(questions.createdAt, week), eq(questions.outcome, "not_found"))),
    db.select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt }).from(user).orderBy(desc(user.createdAt)).limit(5),
    db
      .select({ id: bookRequests.id, subject: bookRequests.subject, classLevel: bookRequests.classLevel, board: bookRequests.board, count: bookRequests.count })
      .from(bookRequests)
      .where(eq(bookRequests.status, "open"))
      .orderBy(desc(bookRequests.count))
      .limit(5),
  ]);

  return {
    users: users.n,
    readyBooks: readyBooks.n,
    questionsThisWeek: asked.n,
    notFoundRate: percent(notFound.n, asked.n),
    latestUsers: latestUsers.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() })),
    topRequests,
  };
}

export const ANALYTICS_DAYS = 30;

export async function getAnalytics(days = ANALYTICS_DAYS) {
  await requireAdmin();
  const db = getDb();
  const since = sql`now() - make_interval(days => ${days})`;
  const inRange = gte(questions.createdAt, since);

  const [daily, outcomes, providers, [cache], topQuestions, [activeUsers]] = await Promise.all([
    db
      .select({ day: sql<string>`to_char(date_trunc('day', ${questions.createdAt}), 'YYYY-MM-DD')`, outcome: questions.outcome, total: count() })
      .from(questions)
      .where(inRange)
      .groupBy(sql`1`, questions.outcome),
    db.select({ outcome: questions.outcome, total: count() }).from(questions).where(inRange).groupBy(questions.outcome),
    db
      .select({ provider: questions.provider, total: count() })
      .from(questions)
      .where(and(inRange, sql`${questions.provider} is not null and ${questions.cached} = 0`))
      .groupBy(questions.provider)
      .orderBy(desc(count())),
    db
      .select({ total: count(), cached: sql<number>`count(*) filter (where ${questions.cached} = 1)`.mapWith(Number) })
      .from(questions)
      .where(inRange),
    db
      .select({ question: sql<string>`lower(${questions.question})`, total: count() })
      .from(questions)
      .where(inRange)
      .groupBy(sql`1`)
      .orderBy(desc(count()))
      .limit(10),
    db.select({ n: sql<number>`count(distinct ${session.userId})`.mapWith(Number) }).from(session).where(gte(session.updatedAt, since)),
  ]);

  const total = cache.total;
  const countOf = (o: string) => outcomes.find((r) => r.outcome === o)?.total ?? 0;
  return {
    days,
    total,
    activeUsers: activeUsers.n,
    daily: fillDays(daily as DailyRow[], days),
    outcomes: [
      { key: "in_book", label: "From the book", total: countOf("in_book") },
      { key: "general", label: "General answer", total: countOf("general") },
      { key: "not_found", label: "Not found", total: countOf("not_found") },
    ].map((o) => ({ ...o, percent: percent(o.total, total) })),
    cacheHitRate: percent(cache.cached, total),
    providers: providers.map((p) => ({ provider: p.provider ?? "unknown", total: p.total })),
    topQuestions,
  };
}
