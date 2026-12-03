import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  vector,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

export const BOARDS = {
  punjab: "Punjab (PCTB)",
  federal: "Federal (FBISE)",
  sindh: "Sindh",
  kpk: "KPK",
  balochistan: "Balochistan",
  "aku-eb": "AKU-EB",
} as const;
export type Board = keyof typeof BOARDS;
export const BOARD_IDS = Object.keys(BOARDS) as [Board, ...Board[]];

export const MEDIUMS = ["english", "urdu"] as const;
export const BOOK_STATUSES = ["processing", "ready", "failed"] as const;
export const OUTCOMES = ["in_book", "general", "not_found"] as const;
export const REQUEST_STATUSES = ["open", "fulfilled", "dismissed"] as const;
export const ANSWER_MODE_VALUES = ["short", "long", "simple"] as const;
export const LANGUAGE_VALUES = ["english", "urdu", "roman-urdu"] as const;
export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

// Must match the embedding model's outputDimensionality (768 saves Neon storage).
export const EMBEDDING_DIMENSIONS = 768;

export const books = pgTable(
  "books",
  {
    id: serial("id").primaryKey(),
    board: text("board", { enum: BOARD_IDS }).notNull(),
    classLevel: integer("class_level").notNull(), // 1–12, validated at the app layer
    subject: text("subject").notNull(),
    title: text("title").notNull(),
    medium: text("medium", { enum: MEDIUMS }).notNull(),
    totalPages: integer("total_pages").notNull().default(0),
    status: text("status", { enum: BOOK_STATUSES }).notNull().default("processing"),
    // Lets an admin hide a ready book from students without deleting its chunks.
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("books_unique").on(t.board, t.classLevel, t.subject, t.medium)],
);

export const chunks = pgTable(
  "chunks",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    chapter: text("chapter"),
    pageNumber: integer("page_number").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }).notNull(),
  },
  (t) => [
    index("chunks_book_id_idx").on(t.bookId),
    // HNSW = fast approximate nearest-neighbour search; cosine matches how we score similarity.
    index("chunks_embedding_hnsw").using("hnsw", t.embedding.op("vector_cosine_ops")),
  ],
);

export type CachedSource = { n: number; chapter: string | null; page: number; snippet: string };

export const answerCache = pgTable("answer_cache", {
  key: text("key").primaryKey(), // sha256 of bookId|question|mode|language
  bookId: integer("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sources: jsonb("sources").$type<CachedSource[]>().notNull(),
  provider: text("provider").notNull(),
  hits: integer("hits").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").references(() => books.id, { onDelete: "set null" }),
  question: text("question").notNull(),
  outcome: text("outcome", { enum: OUTCOMES }).notNull(),
  provider: text("provider"),
  cached: integer("cached").notNull().default(0), // 0/1; kept numeric for simple aggregation
  latencyMs: integer("latency_ms"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usage = pgTable(
  "usage",
  {
    ipHash: text("ip_hash").notNull(), // salted hash only, never the raw IP
    day: text("day").notNull(), // YYYY-MM-DD
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.ipHash, t.day] })],
);

export const bookRequests = pgTable(
  "book_requests",
  {
    id: serial("id").primaryKey(),
    board: text("board", { enum: BOARD_IDS }).notNull(),
    classLevel: integer("class_level").notNull(),
    subject: text("subject").notNull(),
    medium: text("medium", { enum: MEDIUMS }).notNull(),
    count: integer("count").notNull().default(1),
    status: text("status", { enum: REQUEST_STATUSES }).notNull().default("open"),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("book_requests_unique").on(t.board, t.classLevel, t.subject, t.medium)],
);

export const profiles = pgTable("profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  board: text("board", { enum: BOARD_IDS }),
  classLevel: integer("class_level"),
  mode: text("mode", { enum: ANSWER_MODE_VALUES }).notNull().default("short"),
  language: text("language", { enum: LANGUAGE_VALUES }).notNull().default("english"),
  allowGeneral: boolean("allow_general").notNull().default(false),
});

// One row per answer a signed-in user received. `savedAt` set = bookmarked, so history and saved share a table.
export const history = pgTable(
  "history",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    outcome: text("outcome", { enum: OUTCOMES }).notNull(),
    sources: jsonb("sources").$type<CachedSource[]>().notNull(),
    mode: text("mode", { enum: ANSWER_MODE_VALUES }).notNull(),
    language: text("language", { enum: LANGUAGE_VALUES }).notNull(),
    savedAt: timestamp("saved_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("history_user_created_idx").on(t.userId, t.createdAt)],
);

// Which users asked for which request, so one person can't inflate a book's count by clicking repeatedly.
export const bookRequestUsers = pgTable(
  "book_request_users",
  {
    requestId: integer("request_id")
      .notNull()
      .references(() => bookRequests.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.requestId, t.userId] })],
);
