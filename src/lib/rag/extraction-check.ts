export const MIN_AVG_CHARS = 150;
export const MIN_LETTER_RATIO = 0.5;

export type ExtractionCheck = {
  ok: boolean;
  avgChars: number;
  letterRatio: number;
  reason: string | null;
};

/** Detects scanned PDFs (no text layer) and broken-font output (symbols instead of letters). */
export function checkExtraction(pages: string[]): ExtractionCheck {
  const joined = pages.join("");
  const avgChars = pages.length ? joined.replace(/\s/g, "").length / pages.length : 0;
  const nonSpace = joined.replace(/\s/g, "");
  const letters = (nonSpace.match(/\p{L}/gu) ?? []).length;
  const digitsAndPunct = (nonSpace.match(/[\p{N}\p{P}]/gu) ?? []).length;
  // Digits/punctuation are normal in textbooks; only count the truly odd characters against us.
  const letterRatio = nonSpace.length ? (letters + digitsAndPunct) / nonSpace.length : 0;

  if (avgChars < MIN_AVG_CHARS) {
    return {
      ok: false,
      avgChars,
      letterRatio,
      reason: `Average page has only ${Math.round(avgChars)} characters. The PDF is probably scanned (images, no text layer).`,
    };
  }
  if (letterRatio < MIN_LETTER_RATIO) {
    return {
      ok: false,
      avgChars,
      letterRatio,
      reason: "Most extracted text is not letters. The PDF probably has broken fonts (common with Urdu).",
    };
  }
  return { ok: true, avgChars, letterRatio, reason: null };
}
