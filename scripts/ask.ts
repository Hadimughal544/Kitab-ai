import { parseArgs } from "node:util";
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { books } from "../src/db/schema";
import { getDb } from "../src/db";
import { answerQuestion } from "../src/lib/rag/ask";
import { ANSWER_MODES, LANGUAGES, type AnswerMode, type Language } from "../src/lib/rag/prompt";
import { retrieveChunks } from "../src/lib/rag/retrieve";

config({ path: ".env.local" });

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      book: { type: "string" },
      mode: { type: "string", default: "short" },
      language: { type: "string", default: "english" },
      general: { type: "boolean", default: false },
    },
    allowPositionals: true,
  });
  const question = positionals.join(" ").trim();
  const bookId = Number(values.book);
  if (!question || !Number.isInteger(bookId)) {
    console.error('Usage: npm run ask -- --book 1 "your question" [--mode short|long|simple] [--language english|urdu|roman-urdu] [--general]');
    process.exit(1);
  }
  if (!ANSWER_MODES.includes(values.mode as AnswerMode) || !LANGUAGES.includes(values.language as Language)) {
    console.error(`--mode must be one of ${ANSWER_MODES.join("|")}; --language one of ${LANGUAGES.join("|")}`);
    process.exit(1);
  }

  const [book] = await getDb().select().from(books).where(eq(books.id, bookId));
  if (!book) throw new Error(`No book with id ${bookId}. Run npm run books:list.`);
  if (book.status !== "ready") throw new Error(`Book ${bookId} is "${book.status}", not ready.`);

  // Show raw scores so RAG_MIN_SIMILARITY can be tuned from real data.
  const hits = await retrieveChunks(bookId, question);
  console.log(`Chunks above threshold: ${hits.length}`);
  hits.forEach((h, i) => console.log(`  [S${i + 1}] ${h.similarity.toFixed(3)}  p.${h.pageNumber}  ${h.chapter ?? "-"}`));

  const started = Date.now();
  const r = await answerQuestion({
    bookId,
    book: { title: book.title, classLevel: book.classLevel, subject: book.subject, board: book.board },
    question,
    mode: values.mode as AnswerMode,
    language: values.language as Language,
    allowGeneral: values.general,
  });
  console.log(`\nOutcome: ${r.outcome}   Provider: ${r.provider ?? "-"}   ${Date.now() - started}ms\n`);
  console.log(r.answer);
  if (r.sources.length) {
    console.log("\nSources:");
    r.sources.forEach((s) => console.log(`  [S${s.n}] ${s.chapter ?? "-"}, p.${s.page}: ${s.snippet.slice(0, 80).replace(/\s+/g, " ")}...`));
  }
}

main().catch((err) => {
  console.error("\nask failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
