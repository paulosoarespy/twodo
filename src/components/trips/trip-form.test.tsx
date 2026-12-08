import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const createTrip = vi.fn(async () => ({}));
vi.mock("@/actions/trips", () => ({ createTrip: () => createTrip(), updateTrip: vi.fn() }));

import { TripForm } from "./trip-form";

describe("TripForm", () => {
  it("volta antes da ida mostra o erro sem enviar", async () => {
    render(<TripForm />);
    await userEvent.type(screen.getByLabelText("Destino"), "Noronha");
    await userEvent.type(screen.getByLabelText("Ida"), "2026-12-20");
    await userEvent.type(screen.getByLabelText("Volta"), "2026-12-19");
    await userEvent.click(screen.getByRole("button", { name: "Salvar viagem" }));
    expect(await screen.findByText("A volta é antes da ida.")).toBeInTheDocument();
    expect(createTrip).not.toHaveBeenCalled();
  });
  it("custo inválido mostra o erro", async () => {
    render(<TripForm />);
    await userEvent.type(screen.getByLabelText("Destino"), "Noronha");
    await userEvent.type(screen.getByLabelText("Hospedagem (R$)"), "abc");
    await userEvent.click(screen.getByRole("button", { name: "Salvar viagem" }));
    expect(await screen.findByText("Valor inválido.")).toBeInTheDocument();
  });
});

describe("TripForm com vários erros", () => {
  it("mostra os três erros, cada um ligado ao seu campo", async () => {
    render(<TripForm />);
    await userEvent.type(screen.getByLabelText("Ida"), "2026-12-20");
    await userEvent.type(screen.getByLabelText("Volta"), "2026-12-19");
    await userEvent.type(screen.getByLabelText("Hospedagem (R$)"), "abc");
    await userEvent.click(screen.getByRole("button", { name: "Salvar viagem" }));
    expect(await screen.findByLabelText("Destino")).toHaveAccessibleDescription("Para onde vocês vão?");
    expect(screen.getByLabelText("Volta")).toHaveAccessibleDescription("A volta é antes da ida.");
    expect(screen.getByLabelText("Hospedagem (R$)")).toHaveAccessibleDescription("Valor inválido.");
    expect(screen.getByLabelText("Volta")).toHaveAttribute("aria-invalid", "true");
  });
});
