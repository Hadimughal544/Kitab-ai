import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { config } from "dotenv";
import { and, eq } from "drizzle-orm";
import { getDocumentProxy, extractText } from "unpdf";
import { z } from "zod";
import { BOARD_IDS, MEDIUMS, books, chunks } from "../src/db/schema";
import { getDb } from "../src/db";
import { embedTexts } from "../src/lib/ai/gemini";
import { trackChapters } from "../src/lib/rag/chapters";
import { chunkPage, printedPageNumber } from "../src/lib/rag/chunk";
import { checkExtraction } from "../src/lib/rag/extraction-check";
import { ocrWithGemini } from "./ocr";
import { ocrWithTesseract } from "./ocr-local";

config({ path: ".env.local" });

// Free-tier friendly knobs.
const EMBED_BATCH = 100;
const PAUSE_BETWEEN_BATCHES_MS = 4_000;
const INSERT_BATCH = 100;

const argsSchema = z.object({
  file: z.string().min(1),
  board: z.enum(BOARD_IDS),
  class: z.coerce.number().int().min(1).max(12),
  subject: z.string().min(1),
  title: z.string().min(1),
  medium: z.enum(MEDIUMS),
  "page-offset": z.coerce.number().int().default(0),
  replace: z.boolean().default(false),
  force: z.boolean().default(false),
  ocr: z.boolean().default(false),
  "ocr-engine": z.enum(["local", "gemini"]).default("local"),
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const { values } = parseArgs({
    options: {
      file: { type: "string" },
      board: { type: "string" },
      class: { type: "string" },
      subject: { type: "string" },
      title: { type: "string" },
      medium: { type: "string" },
      "page-offset": { type: "string" },
      replace: { type: "boolean" },
      force: { type: "boolean" },
      ocr: { type: "boolean" },
      "ocr-engine": { type: "string" },
    },
  });
  const parsed = argsSchema.safeParse(values);
  if (!parsed.success) {
    console.error("Invalid arguments:\n" + parsed.error.issues.map((i) => `  --${i.path.join(".")}: ${i.message}`).join("\n"));
    console.error('\nExample: npm run ingest -- --file books/punjab-9-physics.pdf --board punjab --class 9 --subject Physics --title "Physics 9" --medium english');
    process.exit(1);
  }
  const a = parsed.data;
  const started = Date.now();
  const db = getDb();

  // Refuse to touch an existing book unless asked to replace it.
  const [existing] = await db
    .select()
    .from(books)
    .where(and(eq(books.board, a.board), eq(books.classLevel, a.class), eq(books.subject, a.subject), eq(books.medium, a.medium)));
  if (existing && !a.replace) {
    console.error(`Book already exists (id ${existing.id}, status ${existing.status}). Pass --replace to re-ingest it.`);
    process.exit(1);
  }

  console.log(`Reading ${a.file} ...`);
  const pdf = await getDocumentProxy(new Uint8Array(await readFile(a.file)));
  const { text: textPages, totalPages } = await extractText(pdf, { mergePages: false });
  console.log(`  ${totalPages} pages extracted.`);

  let pages = textPages;
  if (a.ocr) {
    // Scanned books: read the page images. "local" (default) runs on this computer; "gemini" uses the API,
    // which can be slow under load and refuses some pages of published books. Finished pages are saved.
    const engine = a["ocr-engine"];
    console.log(`Reading ${totalPages} page images with ${engine === "local" ? "local OCR (Tesseract)" : "Gemini"}. Safe to stop and re-run...`);
    const ocr = engine === "local" ? await ocrWithTesseract(pdf, totalPages, a.file, a.medium === "urdu" ? "urd" : "eng") : await ocrWithGemini(pdf, totalPages, a.file);
    pages = ocr.pages;
    if (ocr.fromCache) console.log(`  (${ocr.fromCache} pages were already done in an earlier run)`);
    if (ocr.blocked.length) console.log(`  Skipped ${ocr.blocked.length} page(s) Gemini wouldn't transcribe: ${ocr.blocked.join(", ")}`);
  }

  const check = checkExtraction(pages);
  console.log(`  avg ${Math.round(check.avgChars)} chars/page, letter ratio ${(check.letterRatio * 100).toFixed(0)}%`);
  if (!check.ok) {
    console.error(`\nWARNING: ${check.reason}`);
    if (!a.ocr) console.error("If the PDF is a scan (no selectable text), add --ocr to read the page images (on your computer).");
    if (!a.force) {
      console.error("Stopping. Pass --force to ingest anyway.");
      process.exit(1);
    }
    console.error("--force given, continuing.");
  }

  const chapterByPage = trackChapters(pages);
  const pending: { chapter: string | null; pageNumber: number; content: string }[] = [];
  pages.forEach((text, i) => {
    for (const content of chunkPage(text)) {
      pending.push({ chapter: chapterByPage[i], pageNumber: printedPageNumber(i, a["page-offset"]), content });
    }
  });
  const chapters = new Set(chapterByPage.filter(Boolean));
  console.log(`  ${pending.length} chunks, ${chapters.size} chapters detected.`);
  if (pending.length === 0) {
    console.error("No chunks produced. Nothing to ingest.");
    process.exit(1);
  }

  // Create (or reset) the book row as 'processing'; only flip to 'ready' once everything is stored.
  let bookId: number;
  if (existing) {
    await db.delete(chunks).where(eq(chunks.bookId, existing.id));
    await db.update(books).set({ title: a.title, totalPages, status: "processing" }).where(eq(books.id, existing.id));
    bookId = existing.id;
  } else {
    const [row] = await db
      .insert(books)
      .values({ board: a.board, classLevel: a.class, subject: a.subject, title: a.title, medium: a.medium, totalPages, status: "processing" })
      .returning({ id: books.id });
    bookId = row.id;
  }

  try {
    let done = 0;
    for (let i = 0; i < pending.length; i += EMBED_BATCH) {
      const batch = pending.slice(i, i + EMBED_BATCH);
      const vectors = await embedTexts(batch.map((c) => c.content), "RETRIEVAL_DOCUMENT");
      const rows = batch.map((c, j) => ({ bookId, chapter: c.chapter, pageNumber: c.pageNumber, content: c.content, embedding: vectors[j] }));
      for (let k = 0; k < rows.length; k += INSERT_BATCH) {
        await db.insert(chunks).values(rows.slice(k, k + INSERT_BATCH));
      }
      done += batch.length;
      console.log(`  embedded + stored ${done}/${pending.length}`);
      if (i + EMBED_BATCH < pending.length) await sleep(PAUSE_BETWEEN_BATCHES_MS);
    }
    await db.update(books).set({ status: "ready" }).where(eq(books.id, bookId));
  } catch (err) {
    await db.update(books).set({ status: "failed" }).where(eq(books.id, bookId));
    throw err;
  }

  const secs = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`\nDone. Book id ${bookId}: ${totalPages} pages, ${pending.length} chunks, ${chapters.size} chapters, ${secs}s.`);
}

main().catch((err) => {
  console.error("\nIngest failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
