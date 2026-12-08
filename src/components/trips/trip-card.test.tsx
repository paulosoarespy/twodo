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

describe("TripCard v2", () => {
  it("grande, acontecendo: diz o dia da viagem", () => {
    render(<TripCard size="large" today="2026-12-22" trip={{ ...base, phase: "ongoing" }} />);
    expect(screen.getByText("Acontecendo · dia 3 de 8")).toBeInTheDocument();
    expect(screen.getByText("20–27 dez · 8 dias")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/viagens/t1");
  });

  it("grande, planejada: conta os dias que faltam", () => {
    render(<TripCard size="large" today="2026-12-08" trip={{ ...base, start_date: "2027-03-03", end_date: "2027-03-14" }} />);
    expect(screen.getByText("Planejada · faltam 85 dias")).toBeInTheDocument();
  });

  it("compacto, sem data: conta os lugares salvos", () => {
    render(<TripCard size="compact" today="2026-12-08" trip={{ ...base, start_date: null, end_date: null, phase: "undated", item_count: 4 }} />);
    expect(screen.getByText("4 lugares salvos")).toBeInTheDocument();
  });
});
