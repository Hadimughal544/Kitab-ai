import { describe, expect, it } from "vitest";
import { checkExtraction } from "@/lib/rag/extraction-check";

const good = "Velocity is the rate of change of displacement with time. ".repeat(10);

describe("checkExtraction", () => {
  it("passes normal English text", () => expect(checkExtraction([good, good]).ok).toBe(true));
  it("passes Urdu text", () => {
    expect(checkExtraction(["رفتار وقت کے ساتھ فاصلے کی تبدیلی ہے۔ ".repeat(10)]).ok).toBe(true);
  });
  it("fails near-empty (scanned) pages", () => {
    const r = checkExtraction(["", "12", ""]);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/scanned/);
  });
  it("fails symbol garbage", () => {
    const r = checkExtraction(["■◆●□▲▼◇○".repeat(60)]);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/fonts/);
  });
});
