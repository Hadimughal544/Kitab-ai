import { describe, expect, it, vi } from "vitest";
import { AllProvidersFailedError } from "@/lib/ai/errors";
import { HttpError, parseBody, toErrorResponse } from "@/lib/api/handler";
import { quotaRemaining } from "@/lib/rate-limit";
import { askSchema, bookRequestSchema } from "@/lib/schemas";
import { pickSources } from "@/lib/rag/ask";

const valid = { bookId: 1, question: "What is velocity?", mode: "short", language: "english", allowGeneral: false };
const post = (body: unknown) => new Request("http://x", { method: "POST", body: JSON.stringify(body) });

describe("askSchema", () => {
  it("accepts a valid request and trims the question", () => {
    expect(askSchema.parse({ ...valid, question: "  hello?  " }).question).toBe("hello?");
  });
  it("rejects short, long and malformed input", () => {
    expect(askSchema.safeParse({ ...valid, question: "hi" }).success).toBe(false);
    expect(askSchema.safeParse({ ...valid, question: "x".repeat(501) }).success).toBe(false);
    expect(askSchema.safeParse({ ...valid, mode: "epic" }).success).toBe(false);
    expect(askSchema.safeParse({ ...valid, bookId: "1" }).success).toBe(false);
  });
});

describe("bookRequestSchema", () => {
  it("validates board, class range and medium", () => {
    const ok = { board: "punjab", classLevel: 9, subject: "Physics", medium: "english" };
    expect(bookRequestSchema.safeParse(ok).success).toBe(true);
    expect(bookRequestSchema.safeParse({ ...ok, classLevel: 13 }).success).toBe(false);
    expect(bookRequestSchema.safeParse({ ...ok, board: "mars" }).success).toBe(false);
  });
});

describe("parseBody", () => {
  it("throws a 400 HttpError with a friendly message", async () => {
    const err = await parseBody(post({ ...valid, question: "hi" }), askSchema).catch((e) => e);
    expect(err).toBeInstanceOf(HttpError);
    expect(err.status).toBe(400);
    expect(err.message).toMatch(/3 characters/);
  });
  it("handles non-JSON bodies", async () => {
    const err = await parseBody(new Request("http://x", { method: "POST", body: "nope" }), askSchema).catch((e) => e);
    expect(err.status).toBe(400);
  });
});

describe("toErrorResponse", () => {
  it("keeps the status and extras of HttpError", async () => {
    const res = toErrorResponse(new HttpError(429, "slow", { remaining: 0 }));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "slow", remaining: 0 });
  });
  it("returns 503 for all-providers-failed without leaking details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = toErrorResponse(new AllProvidersFailedError([{ provider: "gemini", message: "key=SECRET" }]));
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json())).not.toContain("SECRET");
  });
  it("returns a generic 500 for unknown errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = toErrorResponse(new Error("db password is hunter2"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("hunter2");
  });
});

describe("quotaRemaining", () => {
  it("never goes below zero", () => {
    expect(quotaRemaining(5, 30)).toBe(25);
    expect(quotaRemaining(31, 30)).toBe(0);
  });
});

describe("pickSources", () => {
  const chunks = [1, 2, 3].map((n) => ({ chapter: `Chapter ${n}`, pageNumber: n * 10, content: "x".repeat(400), similarity: 0.9 }));
  it("returns only cited sources, with trimmed snippets", () => {
    const s = pickSources("Answer [S2].", chunks);
    expect(s.map((x) => x.n)).toEqual([2]);
    expect(s[0].page).toBe(20);
    expect(s[0].snippet).toHaveLength(280);
  });
  it("returns all sources when none are cited", () => {
    expect(pickSources("No cites", chunks)).toHaveLength(3);
  });
});
