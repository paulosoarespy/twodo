import { describe, expect, it } from "vitest";
import { pickRandom } from "./decide";

const a = { id: "a" }, b = { id: "b" }, c = { id: "c" };

describe("pickRandom", () => {
  it("lista vazia devolve null", () => {
    expect(pickRandom([], null)).toBeNull();
  });
  it("com um item devolve ele mesmo que seja o excluído", () => {
    expect(pickRandom([a], "a")).toBe(a);
  });
  it("nunca repete o excluído quando há outro", () => {
    for (let i = 0; i < 50; i++) expect(pickRandom([a, b, c], "b")?.id).not.toBe("b");
  });
  it("usa o gerador dado", () => {
    expect(pickRandom([a, b, c], null, () => 0)).toBe(a);
    expect(pickRandom([a, b, c], null, () => 0.99)).toBe(c);
  });
});
