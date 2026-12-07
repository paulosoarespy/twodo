import { describe, expect, it } from "vitest";
import { normalizePlace } from "./google";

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
