export const CHUNK_SIZE = 1200;
export const CHUNK_OVERLAP = 200;
const MIN_CHUNK_CHARS = 20;

export function printedPageNumber(pdfPageIndex: number, pageOffset: number): number {
  return pdfPageIndex + 1 + pageOffset;
}

// Sentence ends: Latin . ? ! and Urdu full stop ۔ / question mark ؟
function splitSentences(paragraph: string): string[] {
  return paragraph.match(/[^.?!۔؟]+[.?!۔؟]*\s*/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
}

function hardSplit(text: string, size: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
  return out;
}

/** Break a page into units no longer than `size`: paragraphs → sentences → hard cut. */
function toUnits(text: string, size: number): string[] {
  const units: string[] = [];
  for (const para of text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean)) {
    if (para.length <= size) {
      units.push(para);
      continue;
    }
    for (const s of splitSentences(para)) {
      if (s.length <= size) units.push(s);
      else units.push(...hardSplit(s, size));
    }
  }
  return units;
}

// Chunks are built from a single page's text only, so they can never cross a page boundary.
export function chunkPage(text: string, size = CHUNK_SIZE, overlap = CHUNK_OVERLAP): string[] {
  const chunks: string[] = [];
  let current = "";

  const flush = () => {
    const t = current.trim();
    if (t.length >= MIN_CHUNK_CHARS) chunks.push(t);
  };

  for (const unit of toUnits(text, size - overlap - 1)) {
    if (current && current.length + 1 + unit.length > size) {
      flush();
      // Seed the next chunk with the tail of this one so context isn't cut mid-thought.
      const tail = current.slice(-overlap);
      const wordStart = tail.indexOf(" ");
      current = (wordStart >= 0 ? tail.slice(wordStart + 1) : tail).trim();
    }
    current = current ? `${current} ${unit}` : unit;
  }
  flush();

  // A page that is only a few characters is not worth a chunk, unless it is the whole page.
  if (chunks.length === 0 && text.trim().length >= MIN_CHUNK_CHARS) return [text.trim()];
  return chunks;
}
