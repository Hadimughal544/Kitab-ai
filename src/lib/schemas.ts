import { z } from "zod";
import { BOARD_IDS, MEDIUMS } from "@/db/schema";
import { ANSWER_MODES, LANGUAGES } from "@/lib/rag/prompt";

export const askSchema = z.object({
  bookId: z.number().int().positive(),
  question: z.string().trim().min(3, "Please write at least 3 characters.").max(500, "Please keep the question under 500 characters."),
  mode: z.enum(ANSWER_MODES),
  language: z.enum(LANGUAGES),
  allowGeneral: z.boolean(),
});
export type AskRequest = z.infer<typeof askSchema>;

export const bookRequestSchema = z.object({
  board: z.enum(BOARD_IDS),
  classLevel: z.number().int().min(1).max(12),
  subject: z.string().trim().min(2, "Please enter a subject.").max(60),
  medium: z.enum(MEDIUMS),
});
export type BookRequest = z.infer<typeof bookRequestSchema>;

export type CatalogBook = {
  id: number;
  board: (typeof BOARD_IDS)[number];
  classLevel: number;
  subject: string;
  title: string;
  medium: (typeof MEDIUMS)[number];
};

export type AskResponse = {
  outcome: "in_book" | "general" | "not_found";
  answer: string;
  sources: { n: number; chapter: string | null; page: number; snippet: string }[];
  provider: string | null;
  cached: boolean;
  remaining: number;
  /** Set for signed-in users so the answer can be saved; null for guests. */
  historyId: number | null;
};

export type ApiError = { error: string; remaining?: number };
