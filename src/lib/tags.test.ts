import { describe, expect, it } from "vitest";
import { normalizeTags, suggestTags } from "./tags";

describe("normalizeTags", () => {
  it("trim, minúsculas, remove vazias e longas, deduplica", () => {
    expect(normalizeTags([" Japonês ", "japonês", "", "x".repeat(25), "barato"])).toEqual([
      "japonês",
      "barato",
    ]);
  });
  it("no máximo 8", () => {
    expect(normalizeTags(Array.from({ length: 10 }, (_, i) => `t${i}`))).toHaveLength(8);
  });
});

describe("suggestTags", () => {
  it("categoria primeiro, depois tags do espaço, sem as que o item já tem", () => {
    expect(suggestTags(["barato", "japonês"], "Restaurante japonês", ["barato"])).toEqual([
      "restaurante japonês",
      "japonês",
    ]);
  });
});
