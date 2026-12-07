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

describe("AddToTrip", () => {
  it("o diálogo tem descrição para leitor de tela", async () => {
    const { AddToTrip } = await import("./add-to-trip");
    const { default: userEvent } = await import("@testing-library/user-event");
    const { render: r, screen: s } = await import("@testing-library/react");
    r(<AddToTrip tripId="t" kind="restaurant" options={[{ id: "i", title: "Lugar" }]} />);
    await userEvent.click(s.getByRole("button", { name: "Adicionar restaurante" }));
    expect(
      await s.findByRole("dialog", { description: "Escolha um item da lista para ligar a esta viagem." }),
    ).toBeInTheDocument();
  });
});
