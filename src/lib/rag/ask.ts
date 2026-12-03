import { chatWithFallback } from "@/lib/ai/gateway";
import {
  GENERAL_TEMPERATURE,
  RAG_TEMPERATURE,
  buildGeneralSystemPrompt,
  buildRagPrompt,
  buildRagSystemPrompt,
  isNotInBook,
  parseCitations,
  type AnswerMode,
  type BookInfo,
  type Language,
} from "./prompt";
import { retrieveChunks, type RetrievedChunk } from "./retrieve";

export type Outcome = "in_book" | "general" | "not_found";
export type Source = { n: number; chapter: string | null; page: number; snippet: string };
export type AskResult = { outcome: Outcome; answer: string; sources: Source[]; provider: string | null };
export type AskInput = {
  bookId: number;
  book: BookInfo;
  question: string;
  mode: AnswerMode;
  language: Language;
  allowGeneral: boolean;
};

const SNIPPET_CHARS = 280;
const MAX_TOKENS = { short: 400, long: 900, simple: 600 } as const;

export const NOT_FOUND_MESSAGE =
  "I couldn't find this in your textbook. Try rephrasing the question, check the spelling, or turn on general answers.";

/** Keeps only the sources the answer cited (all of them if it cited none). Pure, so it is testable. */
export function pickSources(answer: string, chunks: RetrievedChunk[]): Source[] {
  const all = chunks.map((c, i) => ({
    n: i + 1,
    chapter: c.chapter,
    page: c.pageNumber,
    snippet: c.content.slice(0, SNIPPET_CHARS),
  }));
  const cited = new Set(parseCitations(answer));
  const picked = all.filter((s) => cited.has(s.n));
  return picked.length ? picked : all;
}

export async function answerQuestion(input: AskInput): Promise<AskResult> {
  const { book, question, mode, language } = input;
  const maxTokens = MAX_TOKENS[mode];
  const chunks = await retrieveChunks(input.bookId, question);

  if (chunks.length > 0) {
    const { text, provider } = await chatWithFallback({
      system: buildRagSystemPrompt(book, mode, language),
      prompt: buildRagPrompt(question, chunks),
      maxTokens,
      temperature: RAG_TEMPERATURE,
    });
    if (!isNotInBook(text)) {
      return { outcome: "in_book", answer: text, sources: pickSources(text, chunks), provider };
    }
  }

  if (!input.allowGeneral) {
    return { outcome: "not_found", answer: NOT_FOUND_MESSAGE, sources: [], provider: null };
  }
  const { text, provider } = await chatWithFallback({
    system: buildGeneralSystemPrompt(book, mode, language),
    prompt: question,
    maxTokens,
    temperature: GENERAL_TEMPERATURE,
  });
  return { outcome: "general", answer: text, sources: [], provider };
}
