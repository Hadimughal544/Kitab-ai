import type { z } from "zod";
import { HttpError } from "@/lib/api/handler";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Wraps a Server Action body: validates input with zod, converts expected errors to a result the UI
 * can show, and hides anything unexpected. Authorisation still happens inside `run` (requireUser/requireAdmin).
 */
export function defineAction<S extends z.ZodType, R>(schema: S, run: (input: z.infer<S>) => Promise<R>) {
  return async (raw: z.input<S>): Promise<ActionResult<R>> => {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
    try {
      return { ok: true, data: await run(parsed.data) };
    } catch (err) {
      if (err instanceof HttpError) return { ok: false, error: err.message };
      console.error("[action]", err);
      return { ok: false, error: "Something went wrong. Please try again." };
    }
  };
}
