export class ProviderError extends Error {
  constructor(
    message: string,
    /** True for 429, 5xx, timeout and network errors: worth trying another provider. */
    public readonly retryable: boolean,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export class AllProvidersFailedError extends Error {
  constructor(public readonly failures: { provider: string; message: string }[]) {
    super(
      failures.length
        ? `All AI providers failed: ${failures.map((f) => `${f.provider} (${f.message})`).join("; ")}`
        : "No AI provider is configured. Set at least one API key.",
    );
    this.name = "AllProvidersFailedError";
  }
}

export function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

/** Wraps fetch so timeouts and network failures become retryable ProviderErrors. */
export async function timedFetch(url: string, init: RequestInit, timeoutMs = 30_000): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    throw new ProviderError(timedOut ? "request timed out" : `network error: ${(err as Error).message}`, true);
  }
}
