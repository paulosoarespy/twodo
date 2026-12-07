import { describe, expect, it } from "vitest";
import { pickRecommendation } from "./recommendation";
import type { MovieResult } from "./movie-types";

const m = (id: string, poster = true): MovieResult => ({
  external_id: id,
  title: id,
  image_url: poster ? `https://image.tmdb.org/t/p/w342/${id}.jpg` : null,
  metadata: { year: null, overview: null, genres: [], genre_ids: [], tmdb_rating: null, runtime: null, original_title: null },
});
const list = [m("1"), m("2"), m("3"), m("4", false)];

describe("pickRecommendation", () => {
  it("exclui os que já estão no espaço e os sem pôster", () => {
    for (const seed of ["a", "b", "c", "d", "e"]) {
      expect(pickRecommendation(list, new Set(["1", "2"]), seed)?.external_id).toBe("3");
    }
  });
  it("mesmo seed → mesmo filme", () => {
    expect(pickRecommendation(list, new Set(), "s1|2026-12-07")).toEqual(
      pickRecommendation(list, new Set(), "s1|2026-12-07"),
    );
  });
  it("tudo excluído → null", () => {
    expect(pickRecommendation(list, new Set(["1", "2", "3"]), "x")).toBeNull();
  });
});

describe("pickRecommendation com títulos", () => {
  it("descarta candidato com o mesmo título de um filme manual do espaço", () => {
    const only = [{ ...m("9"), title: "Interestelar" }];
    expect(pickRecommendation(only, new Set(), "x", new Set(["interestelar"]))).toBeNull();
  });
});
