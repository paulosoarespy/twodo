import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/trips", () => ({ linkItem: vi.fn(), unlinkItem: vi.fn() }));

import { AddToTrip } from "./add-to-trip";
import { TripItems } from "./trip-items";

describe("TripItems", () => {
  it("sem itens mostra o vazio", () => {
    render(<TripItems tripId="t1" restaurants={[]} experiences={[]} />);
    expect(screen.getByText("Nada planejado ainda")).toBeInTheDocument();
  });
});

describe("AddToTrip", () => {
  it("o diálogo tem descrição e o item já vinculado fica desabilitado", async () => {
    render(
      <AddToTrip
        tripId="t"
        destination="Lisboa"
        restaurants={[
          { id: "a", title: "Livre", linked: false },
          { id: "b", title: "Taberna", linked: true },
        ]}
        experiences={[]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Adicionar à viagem" }));
    expect(await screen.findByRole("dialog", { description: "Escolham o que querem fazer em Lisboa." })).toBeInTheDocument();
    expect(screen.getByText("já está na viagem")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Taberna/ })).toBeDisabled();
  });
});
