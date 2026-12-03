import { createHash } from "node:crypto";

/** Same question typed slightly differently should hit the same cache entry. */
export function normaliseQuestion(q: string): string {
  return q
    .toLowerCase()
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .replace(/[\s?!.۔؟]+$/u, "")
    .trim();
}

export function cacheKey(bookId: number, question: string, mode: string, language: string): string {
  return createHash("sha256")
    .update([bookId, normaliseQuestion(question), mode, language].join("|"))
    .digest("hex");
}

export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}
