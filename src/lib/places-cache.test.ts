// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
const searchPlaces = vi.fn();
vi.mock("@/lib/places", async (orig) => ({
  ...(await orig<typeof import("@/lib/places")>()),
  searchPlaces: (q: string) => searchPlaces(q),
}));

import { cachedSearchPlaces } from "./places-cache";
import { PlacesUnavailableError } from "./places";

describe("cachedSearchPlaces", () => {
  it("falha do Places vira { ok: false } em vez de exceção (erro não atravessa o use cache)", async () => {
    searchPlaces.mockRejectedValue(new PlacesUnavailableError("sem chave"));
    await expect(cachedSearchPlaces("pizza")).resolves.toEqual({ ok: false });
  });

  it("sucesso devolve os resultados", async () => {
    searchPlaces.mockResolvedValue([{ external_id: "x" }]);
    await expect(cachedSearchPlaces("pizza")).resolves.toEqual({
      ok: true,
      results: [{ external_id: "x" }],
    });
  });
});
