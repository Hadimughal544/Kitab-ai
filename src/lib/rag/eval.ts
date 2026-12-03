import { z } from "zod";
import type { Outcome } from "./ask";

// expectedPage: the printed page the answer should cite, or null if the book does NOT cover the question.
export const evalFileSchema = z.array(
  z.object({ question: z.string().min(3), expectedPage: z.number().int().positive().nullable() }),
);
export type EvalCase = z.infer<typeof evalFileSchema>[number];

/** A case passes when it cites the right page, or (for null) when the system honestly says "not found". */
export function judgeCase(c: EvalCase, result: { outcome: Outcome; pages: number[] }): boolean {
  if (c.expectedPage === null) return result.outcome === "not_found";
  return result.outcome === "in_book" && result.pages.includes(c.expectedPage);
}

export function summarise(passes: boolean[]) {
  const passed = passes.filter(Boolean).length;
  return { passed, total: passes.length, percent: passes.length ? Math.round((passed / passes.length) * 100) : 0 };
}
