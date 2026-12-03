import { cpus } from "node:os";
import { join } from "node:path";
import { createWorker } from "tesseract.js";
import { renderPageAsImage } from "unpdf";
import { cleanTranscription } from "../src/lib/rag/ocr-clean";
import { openOcrCache, type OcrResult, type Pdf } from "./ocr";

// Tesseract reads best around 300 DPI; a textbook page at ~2000px wide is about that.
const IMAGE_WIDTH_PX = 2000;
const MAX_WORKERS = 6;

/**
 * Reads scanned pages on this computer with Tesseract (no network calls except a one-time language-data
 * download, no rate limits, no refusals). `lang` is "eng" for English-medium books and "urd" for Urdu.
 */
export async function ocrWithTesseract(pdf: Pdf, totalPages: number, file: string, lang: string): Promise<OcrResult> {
  const cache = await openOcrCache(file, totalPages);
  if (cache.todo.length === 0) return { pages: cache.pages, blocked: [], fromCache: cache.fromCache };

  const workerCount = Math.max(1, Math.min(MAX_WORKERS, cpus().length - 2, cache.todo.length));
  console.log(`  Using ${workerCount} local OCR workers (language: ${lang}). The first run downloads the language data once.`);
  const workers = await Promise.all(Array.from({ length: workerCount }, () => createWorker(lang, 1, { cachePath: join(cache.dir, "..", "..", ".tessdata") })));

  let done = cache.fromCache;
  let next = 0;
  const run = async (worker: (typeof workers)[number]) => {
    while (next < cache.todo.length) {
      const n = cache.todo[next++];
      const image = await renderPageAsImage(pdf, n, { canvasImport: () => import("@napi-rs/canvas"), format: "png", width: IMAGE_WIDTH_PX });
      const { data } = await worker.recognize(Buffer.from(image));
      const text = cleanTranscription(data.text);
      await cache.save(n, text);
      done++;
      console.log(`  OCR ${done}/${totalPages} done (page ${n}, ${text.length} chars)`);
    }
  };

  try {
    await Promise.all(workers.map(run));
  } finally {
    await Promise.all(workers.map((w) => w.terminate()));
  }
  return { pages: cache.pages, blocked: [], fromCache: cache.fromCache };
}
