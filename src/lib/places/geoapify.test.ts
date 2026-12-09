import { afterEach, describe, expect, it, vi } from "vitest";

import { clearGeocodeCache, geoapifyProvider, normalizeGeoapify } from "./geoapify";
import { PlacesUnavailableError } from "./types";

const fixture = {
  results: [
    {
      place_id: "51a1b2",
      name: "Cantina user_a",
      formatted: "Rua X, 10 - Centro",
      lat: -10.1,
      lon: -40.2,
      category: "catering.restaurant",
    },
    { place_id: "51b3c4", formatted: "Rua Y" },
  ],
};

function mockFetch(body: unknown, status = 200) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  clearGeocodeCache();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("normalizeGeoapify", () => {
  it("converte um lugar com nome em PlaceResult", () => {
    expect(normalizeGeoapify(fixture.results[0])).toEqual({
      source: "geoapify",
      external_id: "51a1b2",
      title: "Cantina user_a",
      image_url: null,
      metadata: {
        address: "Rua X, 10 - Centro",
        google_rating: null,
        google_ratings_count: null,
        category: "Restaurante",
        maps_url: "https://www.google.com/maps/search/?api=1&query=-10.1,-40.2",
        lat: -10.1,
        lng: -40.2,
        photo_name: null,
      },
    });
  });

  it("descarta resultado sem nome", () => {
    expect(normalizeGeoapify(fixture.results[1])).toBeNull();
  });

  it.each([
    ["catering.cafe", "Café"],
    ["catering.bar", "Bar"],
    ["catering.pub", "Bar"],
    ["catering.fast_food", "Lanchonete"],
    ["catering.ice_cream", "Sorveteria"],
    ["catering.biergarten", "Restaurante"],
    ["building.residential", null],
  ])("categoria %s vira %s", (category, label) => {
    expect(normalizeGeoapify({ ...fixture.results[0], category })?.metadata.category).toBe(label);
  });

  it("category com vários valores separados por ';' (formato real da API)", () => {
    const r = normalizeGeoapify({
      ...fixture.results[0],
      category: "building.commercial;catering.fast_food",
    });
    expect(r?.metadata.category).toBe("Lanchonete");
  });

  it("usa a lista categories quando category falta", () => {
    const r = normalizeGeoapify({
      ...fixture.results[0],
      category: undefined,
      categories: ["catering", "catering.cafe"],
    });
    expect(r?.metadata.category).toBe("Café");
  });
});

describe("geoapifyProvider.search", () => {
  it("monta a URL e devolve só lugares com nome", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    const fetchMock = mockFetch(fixture);
    const results = await geoapifyProvider.search("pizza");
    expect(results).toHaveLength(1);
    const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(url).toContain("text=pizza");
    expect(url).toContain("lang=pt");
    expect(url).toContain("limit=10");
    expect(url).toContain("filter=countrycode%3Abr");
    expect(url).toContain("format=json");
    expect(url).not.toContain("bias=");
  });

  it("aplica PLACES_BIAS", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    vi.stubEnv("PLACES_BIAS", "-40.2,-10.1");
    const fetchMock = mockFetch(fixture);
    await geoapifyProvider.search("pizza");
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toContain(
      "bias=proximity%3A-40.2%2C-10.1",
    );
  });

  it("ponto do celular vence o PLACES_BIAS", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    vi.stubEnv("PLACES_BIAS", "-40.2,-10.1");
    const fetchMock = mockFetch(fixture);
    await geoapifyProvider.search("pizza", { lon: -47.93, lat: -19.75 });
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toContain("bias=proximity%3A-47.93%2C-19.75");
  });

  it("sem chave lança PlacesUnavailableError", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "");
    await expect(geoapifyProvider.search("pizza")).rejects.toBeInstanceOf(PlacesUnavailableError);
  });

  it("status 401 lança PlacesUnavailableError", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    mockFetch({ error: "x" }, 401);
    await expect(geoapifyProvider.search("pizza")).rejects.toBeInstanceOf(PlacesUnavailableError);
  });

  it("erro de rede lança PlacesUnavailableError", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    await expect(geoapifyProvider.search("pizza")).rejects.toBeInstanceOf(PlacesUnavailableError);
  });
});

describe("nearby com geocode em cache", () => {
  it("restaurante e hotel no mesmo destino geocodificam uma vez", async () => {
    vi.stubEnv("GEOAPIFY_API_KEY", "k");
    const fn = vi.fn(async (url: string) => {
      const body = url.includes("/v1/geocode/")
        ? { results: [{ lat: -10, lon: -40 }] }
        : { features: [] };
      return new Response(JSON.stringify(body), { status: 200 });
    });
    vi.stubGlobal("fetch", fn);
    await geoapifyProvider.nearby("Destino Cache Teste", "restaurant");
    await geoapifyProvider.nearby("  destino cache teste ", "hotel");
    const geocodes = fn.mock.calls.filter(([u]) => String(u).includes("/v1/geocode/"));
    expect(geocodes).toHaveLength(1);
  });
});
