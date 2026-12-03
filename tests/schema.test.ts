import { describe, expect, it } from "vitest";
import { BOARD_IDS, EMBEDDING_DIMENSIONS } from "@/db/schema";

describe("schema constants", () => {
  it("lists all six boards", () => {
    expect(BOARD_IDS).toEqual(["punjab", "federal", "sindh", "kpk", "balochistan", "aku-eb"]);
  });
  it("uses 768-dimension embeddings", () => {
    expect(EMBEDDING_DIMENSIONS).toBe(768);
  });
});
