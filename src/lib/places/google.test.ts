import { afterEach, describe, expect, it, vi } from "vitest";
import { googleProvider, normalizePlace } from "./google";

const raw = {
  id: "ChIJ123",
  displayName: { text: "Cantina do Bairro", languageCode: "pt" },
  formattedAddress: "Rua A, 10 - São Paulo",
  rating: 4.6,
  userRatingCount: 1200,
  primaryTypeDisplayName: { text: "Restaurante italiano" },
  photos: [{ name: "places/ChIJ123/photos/abc" }],
  googleMapsUri: "https://maps.google.com/?cid=1",
  location: { latitude: -23.5, longitude: -46.6 },
};

describe("normalizePlace", () => {
  it("converte o formato do Google em PlaceResult", () => {
    expect(normalizePlace(raw)).toEqual({
      source: "google",
      external_id: "ChIJ123",
      title: "Cantina do Bairro",
      image_url: "/api/places/photo?name=places%2FChIJ123%2Fphotos%2Fabc",
      metadata: {
        address: "Rua A, 10 - São Paulo",
        google_rating: 4.6,
        google_ratings_count: 1200,
        category: "Restaurante italiano",
        maps_url: "https://maps.google.com/?cid=1",
        lat: -23.5,
        lng: -46.6,
        photo_name: "places/ChIJ123/photos/abc",
      },
    });
  });

  it("sem fotos e sem nota vira null", () => {
    const r = normalizePlace({ ...raw, photos: undefined, rating: undefined });
    expect(r.image_url).toBeNull();
    expect(r.metadata.photo_name).toBeNull();
    expect(r.metadata.google_rating).toBeNull();
  });
});

describe("googleProvider.search com ponto", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("manda locationBias circular de 30 km no ponto", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "k");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ places: [] })));
    vi.stubGlobal("fetch", fetchMock);
    await googleProvider.search("pizza", { lon: -47.93, lat: -19.75 });
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.locationBias).toEqual({ circle: { center: { latitude: -19.75, longitude: -47.93 }, radius: 30000 } });
  });

  it("sem ponto, sem locationBias", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "k");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ places: [] })));
    vi.stubGlobal("fetch", fetchMock);
    await googleProvider.search("pizza");
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.locationBias).toBeUndefined();
  });
});
