import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/actions/trips", () => ({ addSuggestedRestaurant: vi.fn(), chooseLodging: vi.fn() }));

import { SuggestionsPanel } from "./suggestions-panel";
import type { PlaceResult } from "@/lib/places/types";

const hotel = (id: string, url: string): PlaceResult => ({
  source: "geoapify",
  external_id: id,
  title: "Hotel Igual",
  image_url: null,
  metadata: {
    address: `Rua ${id}`,
    google_rating: null,
    google_ratings_count: null,
    category: "Hotel",
    maps_url: url,
    lat: null,
    lng: null,
    photo_name: null,
  },
});

describe("SuggestionsPanel", () => {
  it("'Escolhida' vale só para o hotel com o link gravado, mesmo com nome igual", () => {
    render(
      <SuggestionsPanel
        tripId="t"
        restaurants={[]}
        hotels={[hotel("h1", "https://www.google.com/maps/1"), hotel("h2", "https://www.google.com/maps/2")]}
        linkedIds={[]}
        lodgingUrl="https://www.google.com/maps/2"
        attribution={null}
      />,
    );
    expect(screen.getAllByRole("button", { name: "Escolhida" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Escolher hospedagem" })).toHaveLength(1);
  });
});
