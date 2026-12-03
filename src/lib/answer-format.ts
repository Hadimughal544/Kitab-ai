export type AnswerPart = { type: "text"; text: string } | { type: "cite"; n: number };

/** Splits "…by time [S2]." into text and citation parts so citations can be styled instead of shown raw. */
export function splitCitations(answer: string): AnswerPart[] {
  const parts: AnswerPart[] = [];
  let last = 0;
  for (const m of answer.matchAll(/\s?\[S(\d+)\]/g)) {
    if (m.index > last) parts.push({ type: "text", text: answer.slice(last, m.index) });
    parts.push({ type: "cite", n: Number(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < answer.length) parts.push({ type: "text", text: answer.slice(last) });
  return parts;
}

/** "Chapter 3: Kinematics" + 47 → "Ch. 3 · p. 47". Falls back gracefully without a chapter. */
export function formatSourceLabel(chapter: string | null, page: number): string {
  const m = chapter ? /^(chapter|unit|باب)\s*(\d+)/i.exec(chapter) : null;
  const prefix = m ? `${m[1].toLowerCase() === "unit" ? "Unit" : "Ch."} ${m[2]}` : null;
  return prefix ? `${prefix} · p. ${page}` : `p. ${page}`;
}
