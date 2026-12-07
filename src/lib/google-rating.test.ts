import { describe, expect, it } from "vitest";
import { GOOGLE_RATING_ERROR, parseGoogleRating } from "./google-rating";

describe("parseGoogleRating", () => {
  it.each([
    ["", null],
    ["   ", null],
    ["4,5", 4.5],
    ["4.5", 4.5],
    ["0", 0],
    ["5", 5],
    [" 3,0 ", 3],
  ])("%j vira %j", (input, expected) => {
    expect(parseGoogleRating(input)).toBe(expected);
  });

  it.each(["4.55", "6", "-1", "abc", "5,1", "4,"])("%j é inválido", (input) => {
    expect(parseGoogleRating(input)).toBe("invalid");
  });

  it("mensagem exata", () => {
    expect(GOOGLE_RATING_ERROR).toBe("Use uma nota de 0 a 5, com até 1 casa decimal");
  });
});
