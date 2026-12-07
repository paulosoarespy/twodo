import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/actions/trips", () => ({ linkItem: vi.fn(), unlinkItem: vi.fn() }));

import { TripItems } from "./trip-items";

describe("TripItems", () => {
  it("sem itens mostra o vazio e os botões de adicionar", () => {
    render(<TripItems tripId="t1" restaurants={[]} experiences={[]} linkable={{ restaurants: [], experiences: [] }} />);
    expect(screen.getByText("Nada planejado ainda")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar restaurante" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar experiência" })).toBeInTheDocument();
  });
});
