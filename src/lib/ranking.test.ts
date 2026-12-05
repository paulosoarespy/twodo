import { describe, expect, it } from "vitest";
import { googleDiff, groupByTier, tierFor } from "./ranking";

describe("tierFor", () => {
  it("usa os limites do spec", () => {
    expect(tierFor(4.5)).toBe("top");
    expect(tierFor(4.49)).toBe("otimo");
    expect(tierFor(4.0)).toBe("otimo");
    expect(tierFor(3.0)).toBe("bom");
    expect(tierFor(2.0)).toBe("ok");
    expect(tierFor(1.99)).toBe("evitar");
  });
});

describe("googleDiff", () => {
  it("mostra a diferença com sinal", () => {
    expect(googleDiff(4.3, 4.0)).toBe("+0,3 vs Google");
    expect(googleDiff(4.0, 4.5)).toBe("−0,5 vs Google");
    expect(googleDiff(4.0, 4.04)).toBe("= Google");
    expect(googleDiff(4, null)).toBeNull();
  });
});

describe("groupByTier", () => {
  it("ordena Top → Evitar, nota desc, e omite tiers vazios", () => {
    const groups = groupByTier([
      { id: "a", score: 3.2 },
      { id: "b", score: 4.8 },
      { id: "c", score: 3.9 },
      { id: "d", score: 4.6 },
    ]);
    expect(groups.map((g) => g.tier)).toEqual(["top", "bom"]);
    expect(groups[0].items.map((i) => i.id)).toEqual(["b", "d"]);
    expect(groups[1].items.map((i) => i.id)).toEqual(["c", "a"]);
  });
});
