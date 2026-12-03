import { describe, expect, it } from "vitest";
import { fillDays, likePattern, percent } from "@/lib/admin/analytics-shape";

describe("fillDays", () => {
  const today = new Date("2026-12-10T15:00:00Z");

  it("returns one point per day, oldest first, with zeros", () => {
    const points = fillDays([], 3, today);
    expect(points.map((p) => p.day)).toEqual(["2026-12-08", "2026-12-09", "2026-12-10"]);
    expect(points.every((p) => p.in_book + p.general + p.not_found === 0)).toBe(true);
  });
  it("adds counts to the right day and outcome", () => {
    const points = fillDays(
      [
        { day: "2026-12-09", outcome: "in_book", total: 4 },
        { day: "2026-12-09", outcome: "not_found", total: 1 },
        { day: "2026-12-10", outcome: "general", total: 2 },
      ],
      3,
      today,
    );
    expect(points[1]).toMatchObject({ in_book: 4, not_found: 1, general: 0 });
    expect(points[2]).toMatchObject({ general: 2 });
  });
  it("ignores rows outside the window", () => {
    const points = fillDays([{ day: "2026-01-01", outcome: "in_book", total: 9 }], 3, today);
    expect(points.reduce((n, p) => n + p.in_book, 0)).toBe(0);
  });
});

describe("percent", () => {
  it("rounds and guards divide by zero", () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(0, 0)).toBe(0);
  });
});

describe("likePattern", () => {
  it("escapes wildcards", () => {
    expect(likePattern("100%")).toBe("%100\\%%");
    expect(likePattern("a_b")).toBe("%a\\_b%");
    expect(likePattern("a\\b")).toBe("%a\\\\b%");
    expect(likePattern("plain")).toBe("%plain%");
  });
});
