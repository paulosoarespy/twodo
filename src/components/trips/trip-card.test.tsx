import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TripCard } from "./trip-card";

const base = {
  id: "t1",
  destination: "Noronha",
  start_date: "2026-12-20" as string | null,
  end_date: "2026-12-27" as string | null,
  phase: "planned" as const,
  item_count: 3,
};

describe("TripCard", () => {
  it("destino, datas, dias, fase e itens", () => {
    render(<TripCard trip={base} />);
    expect(screen.getByText("Noronha")).toBeInTheDocument();
    expect(screen.getByText("20–27 dez · 8 dias")).toBeInTheDocument();
    expect(screen.getByText("Planejada")).toBeInTheDocument();
    expect(screen.getByText("3 itens")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/viagens/t1");
  });
  it("sem datas mostra Sem data", () => {
    render(<TripCard trip={{ ...base, start_date: null, end_date: null, phase: "undated", item_count: 1 }} />);
    expect(screen.getAllByText("Sem data").length).toBeGreaterThan(0);
    expect(screen.getByText("1 item")).toBeInTheDocument();
  });
});
