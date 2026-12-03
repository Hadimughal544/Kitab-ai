import { ANSWER_MODE_VALUES, BOARDS, LANGUAGE_VALUES, type Board } from "@/db/schema";

export const ANSWER_MODES = ANSWER_MODE_VALUES;
export type AnswerMode = (typeof ANSWER_MODES)[number];

export const LANGUAGES = LANGUAGE_VALUES;
export type Language = (typeof LANGUAGES)[number];

export type BookInfo = { title: string; classLevel: number; subject: string; board: Board };
export type Excerpt = { chapter: string | null; pageNumber: number; content: string };

export const NOT_IN_BOOK = "NOT_IN_BOOK";
export const RAG_TEMPERATURE = 0.2;
export const GENERAL_TEMPERATURE = 0.4;

const MODE_RULES: Record<AnswerMode, string> = {
  short: "Write a 2-mark board-exam answer: 2 to 4 sentences, including the key definition or formula.",
  long: "Write a 5-mark board-exam answer: a one-line introduction, numbered points or steps, and a one-line conclusion.",
  simple: "Explain in plain, simple words and include one everyday example from life in Pakistan.",
};

const LANGUAGE_RULES: Record<Language, string> = {
  english: "Answer in English.",
  urdu: "Answer in Urdu script. Keep scientific terms in English, as the textbook does.",
  "roman-urdu": "Answer in Roman Urdu (Urdu written in English letters).",
};

export function buildRagSystemPrompt(book: BookInfo, mode: AnswerMode, language: Language): string {
  return [
    `You are a patient tutor for a Pakistani student studying "${book.title}", Class ${book.classLevel}, ${book.subject}, ${BOARDS[book.board]} board.`,
    "Answer ONLY from the textbook excerpts provided. Do not add outside facts.",
    "Cite the excerpts you used as [S1], [S2] and so on.",
    `If the excerpts do not contain the answer, reply with exactly ${NOT_IN_BOOK} and nothing else.`,
    "Write formulas in plain text, for example: v = u + at.",
    MODE_RULES[mode],
    LANGUAGE_RULES[language],
  ].join("\n");
}

export function buildGeneralSystemPrompt(book: BookInfo, mode: AnswerMode, language: Language): string {
  return [
    `You are a patient tutor for a Pakistani student in Class ${book.classLevel} studying ${book.subject}.`,
    "The textbook does not cover this question, so answer from general knowledge at the student's class level.",
    "If the question is not about school subjects, politely refuse and explain that you can only help with schoolwork.",
    "Write formulas in plain text, for example: v = u + at.",
    MODE_RULES[mode],
    LANGUAGE_RULES[language],
  ].join("\n");
}

export function formatExcerpts(excerpts: Excerpt[]): string {
  return excerpts
    .map((e, i) => {
      const where = e.chapter ? `${e.chapter}, page ${e.pageNumber}` : `page ${e.pageNumber}`;
      return `[S${i + 1}] (${where})\n${e.content}`;
    })
    .join("\n---\n");
}

export function buildRagPrompt(question: string, excerpts: Excerpt[]): string {
  return `Textbook excerpts:\n\n${formatExcerpts(excerpts)}\n\nStudent question: ${question}`;
}

/** True only when the whole reply is the sentinel, not when it merely mentions it. */
export function isNotInBook(text: string): boolean {
  return text.trim().replace(/^[\s"'`*.]+|[\s"'`*.]+$/g, "") === NOT_IN_BOOK;
}

/** Sorted unique source numbers cited as [S1], [S2] ... */
export function parseCitations(text: string): number[] {
  const found = new Set<number>();
  for (const m of text.matchAll(/\[S(\d+)\]/g)) found.add(Number(m[1]));
  return [...found].sort((a, b) => a - b);
}
