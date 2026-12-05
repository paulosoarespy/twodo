import { describe, expect, it } from "vitest";
import { placeInputSchema } from "./place-input";

const good = {
  external_id: "ChIJ123",
  title: "Cantina",
  image_url: "/api/places/photo?name=places%2FChIJ123%2Fphotos%2Fabc",
  metadata: {
    address: "Rua A",
    google_rating: 4.6,
    google_ratings_count: 10,
    category: "Italiano",
    maps_url: "https://maps.google.com/?cid=1",
    lat: -23.5,
    lng: -46.6,
    photo_name: "places/ChIJ123/photos/abc",
  },
};

describe("placeInputSchema", () => {
  it("aceita um PlaceResult do proxy", () => {
    expect(placeInputSchema.safeParse(good).success).toBe(true);
  });
  it("recusa image_url de outro host", () => {
    expect(placeInputSchema.safeParse({ ...good, image_url: "https://evil.example/p.gif" }).success).toBe(false);
  });
  it("recusa image_url que não bate com o photo_name", () => {
    expect(
      placeInputSchema.safeParse({ ...good, image_url: "/api/places/photo?name=places%2FX%2Fphotos%2Fy" }).success,
    ).toBe(false);
  });
  it("recusa maps_url fora do Google ou sem https", () => {
    for (const maps_url of ["javascript:alert(1)", "https://evil.example/", "http://maps.google.com/"]) {
      expect(placeInputSchema.safeParse({ ...good, metadata: { ...good.metadata, maps_url } }).success).toBe(false);
    }
  });
  it("recusa nota não numérica e external_id com formato estranho", () => {
    expect(
      placeInputSchema.safeParse({ ...good, metadata: { ...good.metadata, google_rating: "5" } }).success,
    ).toBe(false);
    expect(placeInputSchema.safeParse({ ...good, external_id: "a b/../c" }).success).toBe(false);
  });
});
