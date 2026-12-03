import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { books } from "../src/db/schema";
import { getDb } from "../src/db";
import { answerQuestion } from "../src/lib/rag/ask";
import { evalFileSchema, judgeCase, summarise } from "../src/lib/rag/eval";

config({ path: ".env.local" });

const PAUSE_MS = 2_000; // stay under free-tier request limits

async function main() {
  const { values } = parseArgs({ options: { book: { type: "string" }, file: { type: "string" } } });
  const bookId = Number(values.book);
  if (!Number.isInteger(bookId)) {
    console.error("Usage: npm run eval -- --book <id> [--file evals/custom.json]");
    process.exit(1);
  }
  const file = values.file ?? `evals/book-${bookId}.json`;
  const cases = evalFileSchema.parse(JSON.parse(await readFile(file, "utf8")));

  const [book] = await getDb().select().from(books).where(eq(books.id, bookId));
  if (!book || book.status !== "ready") throw new Error(`Book ${bookId} not found or not ready.`);
  console.log(`Evaluating "${book.title}" with ${cases.length} questions from ${file}\n`);

  const passes: boolean[] = [];
  for (const c of cases) {
    const r = await answerQuestion({
      bookId,
      book: { title: book.title, classLevel: book.classLevel, subject: book.subject, board: book.board },
      question: c.question,
      mode: "short",
      language: "english",
      allowGeneral: false,
    });
    const pages = r.sources.map((s) => s.page);
    const ok = judgeCase(c, { outcome: r.outcome, pages });
    passes.push(ok);
    const expected = c.expectedPage === null ? "not in book" : `p.${c.expectedPage}`;
    console.log(`${ok ? "PASS" : "FAIL"}  ${c.question}\n      expected ${expected} | got ${r.outcome}${pages.length ? ` cited p.${pages.join(", p.")}` : ""}`);
    await new Promise((res) => setTimeout(res, PAUSE_MS));
  }

  const s = summarise(passes);
  console.log(`\n${s.passed}/${s.total} correct (${s.percent}%). Target for v1: at least 8 of 10.`);
}

main().catch((err) => {
  console.error("\neval failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
