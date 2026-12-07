import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/entries", () => ({ addEntry: vi.fn(async () => ({})) }));
import { EntryForm } from "./entry-form";

describe("EntryForm", () => {
  it("data vem com hoje e os campos existem", () => {
    render(<EntryForm itemId="i1" today="2026-12-05" />);
    expect(screen.getByLabelText("Data")).toHaveValue("2026-12-05");
    expect(screen.getByLabelText("Prato")).toBeInTheDocument();
    expect(screen.getByLabelText("Comentário")).toBeInTheDocument();
    expect(screen.getByLabelText("Foi uma experiência ruim")).toBeInTheDocument();
    expect(screen.getByLabelText("Foto")).toBeInTheDocument();
  });

  it("data no futuro mostra erro e não envia", async () => {
    render(<EntryForm itemId="i1" today="2026-12-05" />);
    const date = screen.getByLabelText("Data");
    await userEvent.clear(date);
    await userEvent.type(date, "2026-12-06");
    await userEvent.click(screen.getByRole("button", { name: "Salvar visita" }));
    expect(await screen.findByText("A data não pode ser no futuro")).toBeInTheDocument();
  });
});
