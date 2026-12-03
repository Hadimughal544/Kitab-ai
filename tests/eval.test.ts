import { describe, expect, it } from "vitest";
import { evalFileSchema, judgeCase, summarise } from "@/lib/rag/eval";

describe("judgeCase", () => {
  it("passes when the expected page is cited", () => {
    expect(judgeCase({ question: "q", expectedPage: 47 }, { outcome: "in_book", pages: [12, 47] })).toBe(true);
  });
  it("fails on a wrong page or a non-book answer", () => {
    expect(judgeCase({ question: "q", expectedPage: 47 }, { outcome: "in_book", pages: [12] })).toBe(false);
    expect(judgeCase({ question: "q", expectedPage: 47 }, { outcome: "not_found", pages: [] })).toBe(false);
  });
  it("expects an honest not_found when expectedPage is null", () => {
    expect(judgeCase({ question: "q", expectedPage: null }, { outcome: "not_found", pages: [] })).toBe(true);
    expect(judgeCase({ question: "q", expectedPage: null }, { outcome: "in_book", pages: [3] })).toBe(false);
  });
});

describe("summarise", () => {
  it("counts passes and rounds the percentage", () => {
    expect(summarise([true, true, false])).toEqual({ passed: 2, total: 3, percent: 67 });
    expect(summarise([])).toEqual({ passed: 0, total: 0, percent: 0 });
  });
});

describe("evalFileSchema", () => {
  it("accepts the documented format", () => {
    expect(evalFileSchema.safeParse([{ question: "What is x?", expectedPage: null }]).success).toBe(true);
    expect(evalFileSchema.safeParse([{ question: "What is x?" }]).success).toBe(false);
  });
});
