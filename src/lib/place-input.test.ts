import { describe, expect, it } from "vitest";
import { placeInputSchema } from "./place-input";

const good = {
  source: "google",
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

  it("aceita um resultado do Geoapify", () => {
    expect(placeInputSchema.safeParse(geo).success).toBe(true);
  });
  it("recusa source fora de google/geoapify", () => {
    expect(placeInputSchema.safeParse({ ...geo, source: "manual" }).success).toBe(false);
  });
  it("recusa Geoapify com foto", () => {
    expect(
      placeInputSchema.safeParse({
        ...geo,
        image_url: "/api/places/photo?name=places%2FChIJ123%2Fphotos%2Fabc",
        metadata: { ...geo.metadata, photo_name: "places/ChIJ123/photos/abc" },
      }).success,
    ).toBe(false);
  });
  it("recusa maps_url de outro host no Geoapify", () => {
    expect(
      placeInputSchema.safeParse({ ...geo, metadata: { ...geo.metadata, maps_url: "https://evil.com/" } }).success,
    ).toBe(false);
  });
});

const geo = {
  source: "geoapify",
  external_id: "51a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9",
  title: "Cantina",
  image_url: null,
  metadata: {
    address: "Rua X",
    google_rating: null,
    google_ratings_count: null,
    category: "Restaurante",
    maps_url: "https://www.google.com/maps/search/?api=1&query=-10.1,-40.2",
    lat: -10.1,
    lng: -40.2,
    photo_name: null,
  },
};
