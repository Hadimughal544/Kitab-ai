import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { renderPageAsImage, type getDocumentProxy } from "unpdf";
import { transcribePage, transcribePages } from "../src/lib/ai/vision";
import { cleanTranscription } from "../src/lib/rag/ocr-clean";

export type Pdf = Awaited<ReturnType<typeof getDocumentProxy>>;
export type OcrResult = { pages: string[]; blocked: number[]; fromCache: number };

const pad = (n: number) => String(n).padStart(4, "0");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Finished pages are saved next to the PDF (in the git-ignored books/ folder), so a stop, a rate limit or a
 * crash never loses progress: run the same command again. Both OCR engines share this cache.
 */
export async function openOcrCache(file: string, totalPages: number) {
  const dir = join(dirname(file), ".ocr", basename(file).replace(/[^\w.-]+/g, "_"));
  await mkdir(dir, { recursive: true });
  const path = (n: number) => join(dir, `page-${pad(n)}.txt`);

  const pages: string[] = new Array(totalPages).fill("");
  const todo: number[] = [];
  let fromCache = 0;
  for (let n = 1; n <= totalPages; n++) {
    const cached = await readFile(path(n), "utf8").catch(() => null);
    if (cached === null) todo.push(n);
    else {
      pages[n - 1] = cached;
      fromCache++;
    }
  }
  // Blank pages are saved too, so they aren't retried.
  const save = async (n: number, text: string) => {
    pages[n - 1] = text;
    await writeFile(path(n), text, "utf8");
  };
  return { pages, todo, fromCache, save, dir };
}

// Gemini engine. Free-tier friendly: about 12 requests a minute, 3 pages per request, 3 in flight.
const PAGES_PER_REQUEST = 3;
const CONCURRENCY = 3;
const REQUEST_INTERVAL_MS = 5_000;
const IMAGE_WIDTH_PX = 1400;

/** Reads scanned pages with Gemini. Note: Gemini may refuse pages from published books (RECITATION). */
export async function ocrWithGemini(pdf: Pdf, totalPages: number, file: string): Promise<OcrResult> {
  const cache = await openOcrCache(file, totalPages);
  const blocked: number[] = [];
  if (cache.todo.length === 0) return { pages: cache.pages, blocked, fromCache: cache.fromCache };

  const batches: number[][] = [];
  for (let i = 0; i < cache.todo.length; i += PAGES_PER_REQUEST) batches.push(cache.todo.slice(i, i + PAGES_PER_REQUEST));

  // Spaces out the START of requests, so parallel workers together stay under the per-minute limit.
  let nextSlot = Date.now();
  const paceRequest = async () => {
    const wait = Math.max(0, nextSlot - Date.now());
    nextSlot = Math.max(nextSlot, Date.now()) + REQUEST_INTERVAL_MS;
    if (wait) await sleep(wait);
  };

  let done = cache.fromCache;
  const finish = async (n: number, text: string) => {
    await cache.save(n, text);
    done++;
    console.log(`  OCR ${done}/${totalPages} done (page ${n}, ${text.length} chars)`);
  };
  const render = (n: number) => renderPageAsImage(pdf, n, { canvasImport: () => import("@napi-rs/canvas"), format: "jpeg", quality: 0.85, width: IMAGE_WIDTH_PX });

  async function processBatch(batch: number[]) {
    const images = await Promise.all(batch.map(render));
    await paceRequest();
    const texts = await transcribePages(images);
    if (texts) {
      for (let i = 0; i < batch.length; i++) await finish(batch[i], texts[i]);
      return;
    }
    // The combined reply was unusable: read the pages one at a time so a bad page can't affect the others.
    for (let i = 0; i < batch.length; i++) {
      await paceRequest();
      const result = await transcribePage(images[i]);
      if (result.blockedReason) {
        blocked.push(batch[i]);
        console.warn(`  page ${batch[i]}: not transcribed (${result.blockedReason}); it will be skipped`);
      } else {
        await finish(batch[i], cleanTranscription(result.text));
      }
    }
  }

  let failure: unknown = null;
  let next = 0;
  const worker = async () => {
    while (!failure && next < batches.length) {
      const batch = batches[next++];
      try {
        await processBatch(batch);
      } catch (err) {
        failure ??= err; // stop starting new batches; in-flight ones finish and are saved
        console.error(`\nStopped near pages ${batch[0]}-${batch[batch.length - 1]}: ${err instanceof Error ? err.message : err}`);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  if (failure) {
    console.error(`${done} of ${totalPages} pages are saved. Run the same command again to continue where it stopped.`);
    throw failure;
  }
  return { pages: cache.pages, blocked: blocked.sort((a, b) => a - b), fromCache: cache.fromCache };
}
