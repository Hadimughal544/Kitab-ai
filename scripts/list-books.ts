import { config } from "dotenv";
import { count, eq } from "drizzle-orm";
import { books, chunks } from "../src/db/schema";
import { getDb } from "../src/db";

config({ path: ".env.local" });

async function main() {
  const rows = await getDb()
    .select({
      id: books.id,
      board: books.board,
      class: books.classLevel,
      subject: books.subject,
      medium: books.medium,
      status: books.status,
      pages: books.totalPages,
      chunks: count(chunks.id),
    })
    .from(books)
    .leftJoin(chunks, eq(chunks.bookId, books.id))
    .groupBy(books.id)
    .orderBy(books.id);

  if (rows.length === 0) console.log("No books yet. Run `npm run ingest` first.");
  else console.table(rows);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
