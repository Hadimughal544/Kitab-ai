import { describe, expect, it } from "vitest";
import { chunkPage, printedPageNumber } from "@/lib/rag/chunk";

const sentence = "Velocity is the rate of change of displacement with time. ";

describe("chunkPage", () => {
  it("keeps short pages as one chunk", () => {
    expect(chunkPage(sentence.repeat(3))).toHaveLength(1);
  });
  it("never exceeds the size cap", () => {
    const chunks = chunkPage(sentence.repeat(100));
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(1200);
  });
  it("overlaps consecutive chunks", () => {
    const text = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} about motion and force.`).join(" ");
    const [a, b] = chunkPage(text);
    const tail = a.slice(-60);
    expect(b.includes(tail.split(" ").slice(-3).join(" "))).toBe(true);
  });
  it("splits on the Urdu full stop", () => {
    const urdu = "رفتار وقت کے ساتھ فاصلے کی تبدیلی ہے۔ ".repeat(80);
    const chunks = chunkPage(urdu);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(1200);
  });
  it("hard-splits a huge unbroken string", () => {
    for (const c of chunkPage("x".repeat(5000))) expect(c.length).toBeLessThanOrEqual(1200);
  });
  it("returns nothing for blank pages", () => {
    expect(chunkPage("   \n  ")).toEqual([]);
  });
  it("is page-local: chunks only contain text from the given page", () => {
    const p1 = chunkPage("Alpha page text that is long enough to keep. ");
    const p2 = chunkPage("Beta page text that is long enough to keep. ");
    expect(p1.join(" ")).not.toContain("Beta");
    expect(p2.join(" ")).not.toContain("Alpha");
  });
});

describe("printedPageNumber", () => {
  it("applies index + 1 + offset", () => {
    expect(printedPageNumber(0, 0)).toBe(1);
    expect(printedPageNumber(9, -4)).toBe(6);
  });
});
