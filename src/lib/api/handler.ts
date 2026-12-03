import { connection, type NextRequest } from "next/server";
import type { z } from "zod";
import { AllProvidersFailedError } from "@/lib/ai/errors";
import type { ApiError } from "@/lib/schemas";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly extra: Omit<ApiError, "error"> = {},
  ) {
    super(message);
  }
}

/** Maps any thrown value to a safe response. Never leaks stack traces or provider details. */
export function toErrorResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json({ error: err.message, ...err.extra } satisfies ApiError, { status: err.status });
  }
  console.error("[api]", err);
  if (err instanceof AllProvidersFailedError) {
    return Response.json(
      { error: "Our AI tutors are busy right now. Please try again in a minute." } satisfies ApiError,
      { status: 503 },
    );
  }
  return Response.json({ error: "Something went wrong on our side. Please try again." } satisfies ApiError, { status: 500 });
}

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  const body = await req.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues[0]?.message ?? "Invalid request.");
  }
  return parsed.data;
}

/** Wraps a route so every error goes through toErrorResponse. */
export function route(handler: (req: NextRequest) => Promise<Response>) {
  return async (req: NextRequest) => {
    // Opt out of build-time prerendering: these handlers always depend on the live request/DB.
    // Done before the try block so Next's internal prerender signals are never caught as errors.
    await connection();
    try {
      return await handler(req);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}
