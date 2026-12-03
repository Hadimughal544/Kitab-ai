import { describe, expect, it } from "vitest";
import { buildRagSystemPrompt, formatExcerpts, isNotInBook, parseCitations } from "@/lib/rag/prompt";

const book = { title: "Physics 9", classLevel: 9, subject: "Physics", board: "punjab" } as const;

describe("isNotInBook", () => {
  it("matches the bare sentinel, tolerating whitespace and quotes", () => {
    expect(isNotInBook("NOT_IN_BOOK")).toBe(true);
    expect(isNotInBook("  NOT_IN_BOOK.\n")).toBe(true);
    expect(isNotInBook('"NOT_IN_BOOK"')).toBe(true);
  });
  it("does not match answers that merely mention it", () => {
    expect(isNotInBook("The answer is NOT_IN_BOOK because...")).toBe(false);
    expect(isNotInBook("Velocity is speed with direction [S1].")).toBe(false);
  });
});

describe("parseCitations", () => {
  it("returns sorted unique numbers", () => {
    expect(parseCitations("As shown [S3] and [S1], again [S3].")).toEqual([1, 3]);
  });
  it("returns empty when nothing is cited", () => expect(parseCitations("no cites")).toEqual([]));
});

describe("formatExcerpts", () => {
  it("labels and separates excerpts", () => {
    const out = formatExcerpts([
      { chapter: "Chapter 3: Kinematics", pageNumber: 47, content: "A" },
      { chapter: null, pageNumber: 48, content: "B" },
    ]);
    expect(out).toBe("[S1] (Chapter 3: Kinematics, page 47)\nA\n---\n[S2] (page 48)\nB");
  });
});

describe("buildRagSystemPrompt", () => {
  it("includes book context, sentinel, mode and language rules", () => {
    const p = buildRagSystemPrompt(book, "long", "roman-urdu");
    expect(p).toContain("Physics 9");
    expect(p).toContain("Punjab (PCTB)");
    expect(p).toContain("NOT_IN_BOOK");
    expect(p).toContain("5-mark");
    expect(p).toContain("Roman Urdu");
  });
});
