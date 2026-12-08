import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TripListItem } from "@/lib/trips";
import { HomeHero } from "./home-hero";
import { MatchDecide } from "./match-decide";
import { Shortcuts } from "./shortcuts";

const trip = {
  id: "t1",
  destination: "Lisboa",
  start_date: "2026-12-20",
  end_date: "2026-12-27",
  phase: "planned",
  item_count: 0,
} as unknown as TripListItem;
const pair = { a: { shape: "hexagono" as const, color: "#2563EB" } };

describe("Home v2", () => {
  it("hero mostra a próxima viagem e a contagem", () => {
    render(<HomeHero trip={trip} pair={pair} today="2026-12-08" />);
    expect(screen.getByText("Lisboa")).toBeTruthy();
    expect(screen.getByText(/faltam 12 dias/)).toBeTruthy();
  });

  it("hero sem viagem convida a planejar", () => {
    render(<HomeHero trip={null} pair={pair} today="2026-12-08" />);
    expect(screen.getByText("Nova viagem")).toBeTruthy();
  });

  it("sem par, o Match some", () => {
    render(<MatchDecide hasPartner={false} decideItems={[]} />);
    expect(screen.queryByRole("link", { name: /Match/ })).toBeNull();
  });

  it("atalho de viagem conta as planejadas", () => {
    render(<Shortcuts counts={{ movie: 3, restaurant: 1, experience: 0, trip: 2 }} />);
    expect(screen.getByText("2 planejadas")).toBeTruthy();
  });
});
