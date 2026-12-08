import { describe, expect, it } from "vitest";
import { parseMovieList } from "./movies";

describe("parseMovieList", () => {
  it("rever cai em Já vimos", () => {
    expect(parseMovieList("rewatch")).toBe("done");
  });
  it("aceita as abas e cai em Quero ver no resto", () => {
    expect(parseMovieList("favorite")).toBe("favorite");
    expect(parseMovieList("xyz")).toBe("want");
  });
});
