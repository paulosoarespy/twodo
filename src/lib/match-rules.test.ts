import { describe, expect, it } from "vitest";
import { parseMatchKind, toDeckItem } from "./match-rules";

const base = { id: "1", title: "T", image_url: null };

describe("parseMatchKind", () => {
  it("aceita os três tipos e cai em filme", () => {
    expect(parseMatchKind("restaurant")).toBe("restaurant");
    expect(parseMatchKind("experience")).toBe("experience");
    expect(parseMatchKind("trip")).toBe("movie");
    expect(parseMatchKind(undefined)).toBe("movie");
  });
});

describe("toDeckItem", () => {
  it("filme: ano e gêneros", () => {
    const d = toDeckItem({ ...base, kind: "movie", metadata: { year: 2014, genres: ["Drama", "Ficção"] } });
    expect(d.subtitle).toBe("2014 · Drama, Ficção");
  });
  it("restaurante: categoria", () => {
    expect(toDeckItem({ ...base, kind: "restaurant", metadata: { category: "Japonês" } }).subtitle).toBe("Japonês");
  });
  it("experiência: local; sem dados fica null", () => {
    expect(toDeckItem({ ...base, kind: "experience", metadata: { place: "Noronha" } }).subtitle).toBe("Noronha");
    expect(toDeckItem({ ...base, kind: "experience", metadata: {} }).subtitle).toBeNull();
  });
});
