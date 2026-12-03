export type Chapter = { number: number; title: string; label: string };

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const EXT_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹";

function toAsciiDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : EXT_ARABIC_INDIC.indexOf(d));
  });
}

// "Chapter 3: Kinematics", "UNIT 5 - Heat", "باب 2 حرکت". The keyword must start the line,
// so body text such as "see chapter 3 for details" is not a heading.
const HEADING = /^\s*(?:chapter|unit|باب)\s*[:.\-–]?\s*([0-9٠-٩۰-۹]{1,2})(?![0-9٠-٩۰-۹])\s*[:.\-–—]?\s*(.*)$/i;

const HEAD_LINES = 8; // headings sit at the top of a page
const TOC_THRESHOLD = 3; // a page listing 3+ chapters is a table of contents

function lines(pageText: string): string[] {
  return pageText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
}

function parseHeading(line: string): Chapter | null {
  const m = HEADING.exec(line);
  if (!m) return null;
  const number = Number(toAsciiDigits(m[1]));
  const title = m[2].trim().slice(0, 80);
  const keyword = /^\s*(unit|باب)/i.exec(line)?.[1]?.toLowerCase();
  const word = keyword === "unit" ? "Unit" : keyword ? "باب" : "Chapter";
  return { number, title, label: title ? `${word} ${number}: ${title}` : `${word} ${number}` };
}

export function detectChapter(pageText: string): Chapter | null {
  for (const line of lines(pageText).slice(0, HEAD_LINES)) {
    const found = parseHeading(line);
    if (found) return found;
  }
  return null;
}

export function isTableOfContents(pageText: string): boolean {
  return lines(pageText).filter((l) => parseHeading(l)).length >= TOC_THRESHOLD;
}

/** Returns the chapter label (or null) in effect for each page; headings carry forward. */
export function trackChapters(pages: string[]): (string | null)[] {
  let current: string | null = null;
  return pages.map((text) => {
    if (!isTableOfContents(text)) {
      const found = detectChapter(text);
      if (found) current = found.label;
    }
    return current;
  });
}
