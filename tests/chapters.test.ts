import { describe, expect, it } from "vitest";
import { detectChapter, isTableOfContents, trackChapters } from "@/lib/rag/chapters";

describe("detectChapter", () => {
  it("finds English headings", () => {
    expect(detectChapter("Chapter 3: Kinematics\nBody text")?.label).toBe("Chapter 3: Kinematics");
    expect(detectChapter("UNIT 5 - Heat\nx")?.number).toBe(5);
  });
  it("finds Urdu headings with Urdu digits", () => {
    const c = detectChapter("باب ۲ حرکت\nمتن");
    expect(c?.number).toBe(2);
  });
  it("ignores mentions inside body text and headings far down the page", () => {
    expect(detectChapter("As seen in chapter 3 we learn")).toBeNull();
    const far = Array(12).fill("filler line").join("\n") + "\nChapter 9: Late";
    expect(detectChapter(far)).toBeNull();
  });
});

describe("table of contents", () => {
  const toc = "Contents\nChapter 1: A\nChapter 2: B\nChapter 3: C";
  it("is detected at 3+ headings", () => expect(isTableOfContents(toc)).toBe(true));
  it("does not change the current chapter", () => {
    const r = trackChapters(["Chapter 1: Intro\ntext", toc, "plain page"]);
    expect(r).toEqual(["Chapter 1: Intro", "Chapter 1: Intro", "Chapter 1: Intro"]);
  });
});

describe("trackChapters", () => {
  it("carries forward and switches", () => {
    const r = trackChapters(["front matter", "Chapter 1: A\nx", "more", "Chapter 2: B\ny"]);
    expect(r).toEqual([null, "Chapter 1: A", "Chapter 1: A", "Chapter 2: B"]);
  });
});
