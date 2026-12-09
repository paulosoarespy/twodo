import { describe, expect, it } from "vitest";
import { parseMovieList, parseMovieView } from "./movies";

describe("parseMovieList", () => {
  it("rever cai em Já vimos", () => {
    expect(parseMovieList("rewatch")).toBe("done");
  });
  it("aceita as abas e cai em Quero ver no resto", () => {
    expect(parseMovieList("favorite")).toBe("favorite");
    expect(parseMovieList("xyz")).toBe("want");
  });
});

describe("parseMovieView", () => {
  it("?ver=lista vira lista; o resto, prateleiras", () => {
    expect(parseMovieView("lista")).toBe("list");
    expect(parseMovieView(undefined)).toBe("shelves");
    expect(parseMovieView("grade")).toBe("shelves");
    expect(parseMovieView(["lista", "x"])).toBe("shelves");
  });
});
