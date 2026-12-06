// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
const search = vi.fn();
const getPlacesProvider = vi.fn((env: Record<string, string | undefined>) => ({
  source: env.PLACES_PROVIDER,
  search,
}));
vi.mock("@/lib/places", async (orig) => ({
  ...(await orig<typeof import("@/lib/places")>()),
  getPlacesProvider: (env: Record<string, string | undefined>) => getPlacesProvider(env),
}));

import { cachedSearchPlaces } from "./places-cache";
import { PlacesUnavailableError } from "./places";

describe("cachedSearchPlaces", () => {
  it("falha do Places vira { ok: false } em vez de exceção (erro não atravessa o use cache)", async () => {
    search.mockRejectedValue(new PlacesUnavailableError("sem chave"));
    await expect(cachedSearchPlaces("pizza", "geoapify")).resolves.toEqual({ ok: false });
  });

  it("sucesso devolve os resultados", async () => {
    search.mockResolvedValue([{ external_id: "x" }]);
    await expect(cachedSearchPlaces("pizza", "geoapify")).resolves.toEqual({
      ok: true,
      results: [{ external_id: "x" }],
    });
  });

  it("o provedor faz parte da chamada (e da chave do cache)", async () => {
    search.mockResolvedValue([]);
    await cachedSearchPlaces("pizza", "google");
    expect(getPlacesProvider).toHaveBeenLastCalledWith({ PLACES_PROVIDER: "google" });
  });
});
