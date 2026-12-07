// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { clearGeocodeCache, geoapifyProvider } from "./geoapify";
import { googleProvider } from "./google";
import { searchNearby } from "./index";

afterEach(() => {
  clearGeocodeCache();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const geocode = { results: [{ place_id: "g1", name: "Lisboa", lat: 38.7, lon: -9.1 }] };
const places = {
  type: "FeatureCollection",
  features: [
    {
      properties: {
        place_id: "p1",
        name: "Hotel user_a",
        formatted: "Rua A, 1",
        lat: 38.71,
        lon: -9.13,
        categories: ["accommodation", "accommodation.hotel"],
      },
    },
    { properties: { place_id: "p2", name: "Hotel user_b", lat: 38.72, lon: -9.14, categories: ["accommodation.hotel"] } },
  ],
};

function mockSequence(...bodies: unknown[]) {
  const fn = vi.fn();
  for (const b of bodies) fn.mockResolvedValueOnce(new Response(JSON.stringify(b), { status: 200 }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("geoapify nearby", () => {
  it("geocodifica o destino e busca no raio com a lon/lat encontrada", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    const fetch = mockSequence(geocode, places);
    const res = await geoapifyProvider.nearby("Lisboa", "hotel");
    expect(res.map((r) => r.title)).toEqual(["Hotel user_a", "Hotel user_b"]);
    const url = String(fetch.mock.calls[1][0]);
    expect(url).toContain("https://api.geoapify.com/v2/places?");
    expect(decodeURIComponent(url)).toContain("filter=circle:-9.1,38.7,5000");
    expect(decodeURIComponent(url)).toContain("categories=accommodation.hotel");
  });

  it("hotel vem com a categoria Hotel", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    mockSequence(geocode, places);
    const [first] = await geoapifyProvider.nearby("Lisboa", "hotel");
    expect(first.metadata.category).toBe("Hotel");
  });

  it("restaurante usa catering.restaurant", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    const fetch = mockSequence(geocode, { features: [] });
    await geoapifyProvider.nearby("Lisboa", "restaurant");
    expect(decodeURIComponent(String(fetch.mock.calls[1][0]))).toContain("categories=catering.restaurant");
  });

  it("destino não encontrado devolve [] sem buscar lugares", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    const fetch = mockSequence({ results: [] });
    await expect(geoapifyProvider.nearby("asdfgh", "restaurant")).resolves.toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("google nearby", () => {
  it("usa text search com 'hotéis em <destino>'", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "k");
    const fetch = mockSequence({ places: [] });
    await googleProvider.nearby("Lisboa", "hotel");
    const body = JSON.parse(String((fetch.mock.calls[0][1] as RequestInit).body));
    expect(body.textQuery).toBe("hotéis em Lisboa");
  });

  it("restaurante usa 'restaurantes em <destino>'", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "k");
    const fetch = mockSequence({ places: [] });
    await googleProvider.nearby("Lisboa", "restaurant");
    const body = JSON.parse(String((fetch.mock.calls[0][1] as RequestInit).body));
    expect(body.textQuery).toBe("restaurantes em Lisboa");
  });
});

describe("searchNearby", () => {
  it("destino com menos de 2 caracteres devolve [] sem chamar a rede", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(searchNearby("a", "hotel")).resolves.toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("no máximo 8 resultados", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    const many = {
      features: Array.from({ length: 12 }, (_, i) => ({
        properties: { place_id: `p${i}`, name: `Lugar ${i}`, lat: 1, lon: 1, categories: ["catering.restaurant"] },
      })),
    };
    mockSequence(geocode, many);
    await expect(searchNearby("Lisboa", "restaurant")).resolves.toHaveLength(8);
  });
});
