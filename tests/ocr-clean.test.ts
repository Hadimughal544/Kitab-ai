import { describe, expect, it } from "vitest";
import { cleanTranscription } from "@/lib/rag/ocr-clean";

describe("cleanTranscription", () => {
  it("removes a wrapping code fence", () => {
    expect(cleanTranscription("```text\nVelocity is speed.\n```")).toBe("Velocity is speed.");
  });
  it("collapses long blank runs and trailing spaces", () => {
    expect(cleanTranscription("A  \n\n\n\n\nB")).toBe("A\n\nB");
  });
  it("keeps normal text, including Urdu, unchanged", () => {
    expect(cleanTranscription("رفتار ایک مقدار ہے۔")).toBe("رفتار ایک مقدار ہے۔");
  });
  it("returns empty for blank pages", () => {
    expect(cleanTranscription("  \n ")).toBe("");
  });
});

import { splitPages } from "@/lib/rag/ocr-clean";

describe("splitPages", () => {
  it("splits a well-formed multi-page reply", () => {
    const raw = "=== PAGE 1 ===\nFirst page.\n\n=== PAGE 2 ===\nSecond page.\n=== PAGE 3 ===\n";
    expect(splitPages(raw, 3)).toEqual(["First page.", "Second page.", ""]);
  });
  it("returns null when a page marker is missing or out of order", () => {
    expect(splitPages("=== PAGE 1 ===\nA\n=== PAGE 3 ===\nC", 2)).toBeNull();
    expect(splitPages("=== PAGE 2 ===\nA\n=== PAGE 1 ===\nB", 2)).toBeNull();
    expect(splitPages("no markers at all", 2)).toBeNull();
  });
});
