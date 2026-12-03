import type { ApiError, AskRequest, AskResponse, BookRequest } from "@/lib/schemas";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; remaining?: number };

const NETWORK_ERROR = "Can't reach the server. Check your internet connection and try again.";

async function request<T>(url: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, body === undefined ? undefined : {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const err = json as Partial<ApiError> | null;
      return { ok: false, error: err?.error ?? "Something went wrong. Please try again.", remaining: err?.remaining };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
}

export const askQuestion = (body: AskRequest) => request<AskResponse>("/api/ask", body);
export const requestBook = (body: BookRequest) => request<{ ok: true }>("/api/book-requests", body);
export const fetchRemaining = () => request<{ remaining: number }>("/api/usage");
