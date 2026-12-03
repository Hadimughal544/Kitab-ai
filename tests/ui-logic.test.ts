import { describe, expect, it } from "vitest";
import { formatSourceLabel, splitCitations } from "@/lib/answer-format";
import { DEFAULT_PREFERENCES, parsePreferences } from "@/hooks/use-preferences";
import { askReducer, initialAskState, type AskState } from "@/hooks/use-ask";
import type { AskResponse } from "@/lib/schemas";

const response: AskResponse = { outcome: "in_book", answer: "a", sources: [], provider: "x", cached: false, remaining: 7, historyId: null };

describe("splitCitations", () => {
  it("separates citations from text", () => {
    expect(splitCitations("Speed is distance over time [S1]. Done.")).toEqual([
      { type: "text", text: "Speed is distance over time" },
      { type: "cite", n: 1 },
      { type: "text", text: ". Done." },
    ]);
  });
  it("returns one text part when there are none", () => {
    expect(splitCitations("plain")).toEqual([{ type: "text", text: "plain" }]);
  });
});

describe("formatSourceLabel", () => {
  it("shortens chapter, unit and Urdu headings", () => {
    expect(formatSourceLabel("Chapter 3: Kinematics", 47)).toBe("Ch. 3 · p. 47");
    expect(formatSourceLabel("Unit 5 - Heat", 9)).toBe("Unit 5 · p. 9");
    expect(formatSourceLabel("باب 2: حرکت", 12)).toBe("Ch. 2 · p. 12");
  });
  it("falls back to the page alone", () => {
    expect(formatSourceLabel(null, 3)).toBe("p. 3");
  });
});

describe("parsePreferences", () => {
  it("returns defaults for missing or corrupt storage", () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences("{not json")).toEqual(DEFAULT_PREFERENCES);
  });
  it("keeps valid fields and repairs invalid ones", () => {
    expect(parsePreferences('{"mode":"long","language":"klingon","allowGeneral":true}')).toEqual({
      mode: "long",
      language: "english",
      allowGeneral: true,
    });
  });
});

describe("askReducer", () => {
  const submitted = askReducer(initialAskState, { type: "submit", id: 1, question: "q" });

  it("adds a pending message and sets loading", () => {
    expect(submitted.loading).toBe(true);
    expect(submitted.messages).toEqual([{ id: 1, question: "q", response: null }]);
  });
  it("attaches the response and updates the quota", () => {
    const s = askReducer(submitted, { type: "success", id: 1, response });
    expect(s.loading).toBe(false);
    expect(s.messages[0].response).toBe(response);
    expect(s.remaining).toBe(7);
  });
  it("removes the pending message on failure and keeps the error", () => {
    const s: AskState = askReducer(submitted, { type: "failure", id: 1, error: "limit", remaining: 0 });
    expect(s.messages).toEqual([]);
    expect(s.error).toBe("limit");
    expect(s.remaining).toBe(0);
  });
});
