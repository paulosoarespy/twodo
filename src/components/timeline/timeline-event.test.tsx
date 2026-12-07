import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TimelineEventCard } from "./timeline-event";
import type { TimelineEvent } from "@/lib/timeline-rules";

const author = { id: "u1", display_name: "user_a", shape: "hexagono" as const, color: null };

function entry(over: Partial<TimelineEvent & { type: "entry" }> = {}): TimelineEvent {
  return {
    type: "entry",
    id: "e1",
    date: "2026-12-05",
    created_at: "2026-12-05T10:00:00Z",
    kind: "movie",
    item: { id: "m1", title: "Filme X", image_url: null },
    author,
    note: null,
    dish: null,
    negative: false,
    photo_url: null,
    ...over,
  };
}

describe("TimelineEventCard", () => {
  it("registro de filme: título com link, 'Sessão' e autor", () => {
    render(<TimelineEventCard event={entry()} />);
    expect(screen.getByRole("link", { name: /Filme X/ })).toHaveAttribute("href", "/filmes/m1");
    expect(screen.getByText("Sessão")).toBeInTheDocument();
    expect(screen.getByText("user_a")).toBeInTheDocument();
  });

  it("restaurante negativo mostra o selo e o prato", () => {
    render(<TimelineEventCard event={entry({ kind: "restaurant", negative: true, dish: "Ramen" })} />);
    expect(screen.getByText("Ponto negativo")).toBeInTheDocument();
    expect(screen.getByText("Ramen")).toBeInTheDocument();
    expect(screen.getByText("Visita")).toBeInTheDocument();
  });

  it("viagem com link e destino", () => {
    render(
      <TimelineEventCard
        event={{ type: "trip", id: "t1", date: "2026-12-01", created_at: "x", destination: "Lisboa", end_date: null }}
      />,
    );
    expect(screen.getByRole("link", { name: /Viagem para Lisboa/ })).toHaveAttribute("href", "/viagens/t1");
  });

  it("foto com alt do tipo", () => {
    render(<TimelineEventCard event={entry({ photo_url: "https://x/y.jpg" })} />);
    expect(screen.getByAltText("Foto da sessão")).toBeInTheDocument();
  });
});
