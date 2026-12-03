import { cacheLife, cacheTag } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { books } from "@/db/schema";
import type { CatalogBook } from "@/lib/schemas";

export async function getReadyBooks(): Promise<CatalogBook[]> {
  return getDb()
    .select({
      id: books.id,
      board: books.board,
      classLevel: books.classLevel,
      subject: books.subject,
      title: books.title,
      medium: books.medium,
    })
    .from(books)
    .where(and(eq(books.status, "ready"), eq(books.published, true)))
    .orderBy(books.classLevel, books.subject);
}

/** Cached for the page: the catalog changes only when an admin ingests a book. */
export async function getCachedCatalog(): Promise<CatalogBook[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return getReadyBooks();
}
