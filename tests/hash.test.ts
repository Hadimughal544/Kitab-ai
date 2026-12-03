import { describe, expect, it } from "vitest";
import { cacheKey, hashIp, normaliseQuestion } from "@/lib/hash";

describe("normaliseQuestion", () => {
  it("ignores case, spacing and trailing punctuation", () => {
    expect(normaliseQuestion("  What  is Velocity?? ")).toBe("what is velocity");
    expect(normaliseQuestion("رفتار کیا ہے؟")).toBe("رفتار کیا ہے");
  });
});

describe("cacheKey", () => {
  it("is stable for equivalent questions", () => {
    expect(cacheKey(1, "What is velocity?", "short", "english")).toBe(cacheKey(1, " what is  velocity ", "short", "english"));
  });
  it("differs by book, mode and language", () => {
    const base = cacheKey(1, "q", "short", "english");
    expect(cacheKey(2, "q", "short", "english")).not.toBe(base);
    expect(cacheKey(1, "q", "long", "english")).not.toBe(base);
    expect(cacheKey(1, "q", "short", "urdu")).not.toBe(base);
  });
});

describe("hashIp", () => {
  it("is salted and deterministic", () => {
    expect(hashIp("1.2.3.4", "a")).toBe(hashIp("1.2.3.4", "a"));
    expect(hashIp("1.2.3.4", "a")).not.toBe(hashIp("1.2.3.4", "b"));
  });
});
