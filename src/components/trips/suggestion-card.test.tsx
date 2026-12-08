import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const addSuggestedRestaurant = vi.fn(async () => ({}));
const chooseLodging = vi.fn(async () => ({}));
vi.mock("@/actions/trips", () => ({
  addSuggestedRestaurant: (...a: unknown[]) => addSuggestedRestaurant(...(a as [])),
  chooseLodging: (...a: unknown[]) => chooseLodging(...(a as [])),
}));

import { SuggestionCard } from "./suggestion-card";
import { SuggestionsPanel } from "./suggestions-panel";
import type { PlaceResult } from "@/lib/places/types";

const place = (id: string, title: string, category = "Restaurante"): PlaceResult => ({
  source: "geoapify",
  external_id: id,
  title,
  image_url: null,
  metadata: {
    address: "Rua A, 1",
    google_rating: null,
    google_ratings_count: null,
    category,
    maps_url: "https://www.google.com/maps/search/?api=1&query=1,2",
    lat: 1,
    lng: 2,
    photo_name: null,
  },
});

describe("SuggestionCard", () => {
  it("restaurante já ligado mostra 'Na viagem' desabilitado", () => {
    render(<SuggestionCard tripId="t1" kind="restaurant" place={place("p1", "Cantina user_a")} done />);
    expect(screen.getByRole("button", { name: "Na viagem" })).toBeDisabled();
  });

  it("adicionar restaurante chama a ação e vira 'Na viagem'", async () => {
    render(<SuggestionCard tripId="t1" kind="restaurant" place={place("p1", "Cantina user_a")} done={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Adicionar à viagem" }));
    expect(addSuggestedRestaurant).toHaveBeenCalledWith("t1", expect.objectContaining({ external_id: "p1" }));
    expect(await screen.findByRole("button", { name: "Na viagem" })).toBeDisabled();
  });

  it("hotel escolhido mostra 'Escolhida'", () => {
    render(<SuggestionCard tripId="t1" kind="hotel" place={place("h1", "Hotel user_b", "Hotel")} done />);
    expect(screen.getByRole("button", { name: "Escolhida" })).toBeDisabled();
  });

  it("mostra categoria, endereço e link do mapa", () => {
    render(<SuggestionCard tripId="t1" kind="hotel" place={place("h1", "Hotel user_b", "Hotel")} done={false} />);
    expect(screen.getByText("Hotel · Rua A, 1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver no mapa" })).toHaveAttribute("rel", "noopener noreferrer");
  });
});

describe("SuggestionsPanel", () => {
  it("sem resultados mostra a mensagem do destino", () => {
    render(
      <SuggestionsPanel tripId="t1" restaurants={[]} hotels={[]} linkedIds={[]} lodgingUrl={null} attribution={null} />,
    );
    expect(screen.getByText("Não achamos sugestões para esse destino.")).toBeInTheDocument();
  });

  it("troca entre restaurantes e hotéis", async () => {
    render(
      <SuggestionsPanel
        tripId="t1"
        restaurants={[place("p1", "Cantina user_a")]}
        hotels={[place("h1", "Hotel user_b", "Hotel")]}
        linkedIds={[]}
        lodgingUrl="https://www.google.com/maps/search/?api=1&query=1,2"
        attribution="Dados © OpenStreetMap"
      />,
    );
    expect(screen.getByText("Cantina user_a")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Hotéis" }));
    expect(screen.getByText("Hotel user_b")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Escolhida" })).toBeDisabled();
    expect(screen.getByText("Dados © OpenStreetMap")).toBeInTheDocument();
  });
});
