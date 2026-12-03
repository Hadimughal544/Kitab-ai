/** Gemini sometimes wraps a transcription in a code fence or adds blank-line runs; tidy that before chunking. */
export function cleanTranscription(raw: string): string {
  return raw
    .replace(/^\s*```[a-z]*\s*\n?/i, "")
    .replace(/\n?\s*```\s*$/i, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const PAGE_MARKER = /^=== PAGE (\d+) ===[ \t]*$/gm;

/**
 * Splits a multi-page transcription ("=== PAGE 1 ===" ... "=== PAGE 2 ===") back into one string per page.
 * Returns null unless exactly pages 1..count are present in order, so a confused answer is never mis-assigned.
 */
export function splitPages(raw: string, count: number): string[] | null {
  const marks = [...raw.matchAll(PAGE_MARKER)];
  if (marks.length !== count) return null;
  const pages: string[] = [];
  for (let i = 0; i < marks.length; i++) {
    if (Number(marks[i][1]) !== i + 1) return null;
    const start = marks[i].index + marks[i][0].length;
    const end = i + 1 < marks.length ? marks[i + 1].index : raw.length;
    pages.push(cleanTranscription(raw.slice(start, end)));
  }
  return pages;
}
