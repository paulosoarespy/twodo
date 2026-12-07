import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/ratings", () => ({ saveRating: vi.fn(async () => ({})) }));
import { RatingForm } from "./rating-form";

describe("RatingForm", () => {
  it("consistência bloqueada com 2 visitas", () => {
    render(<RatingForm itemId="i" visitCount={2} kind="restaurant" />);
    expect(screen.getByText("Libera depois de 3 visitas (faltam 1)")).toBeInTheDocument();
    for (const radio of screen.getAllByRole("radio", { name: /Consistência/ })) {
      expect(radio).toBeDisabled();
    }
  });

  it("consistência liberada com 3 visitas", () => {
    render(<RatingForm itemId="i" visitCount={3} kind="restaurant" />);
    for (const radio of screen.getAllByRole("radio", { name: /Consistência/ })) {
      expect(radio).toBeEnabled();
    }
  });

  it("enviar sem comida mostra erro", async () => {
    render(<RatingForm itemId="i" visitCount={1} kind="restaurant" />);
    await userEvent.click(screen.getByRole("radio", { name: "Ambiente 4" }));
    await userEvent.click(screen.getByRole("radio", { name: "Atendimento 4" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar avaliação" }));
    expect(await screen.findByText("Dê nota para ambiente, comida e atendimento")).toBeInTheDocument();
  });
});

describe("RatingForm de filme", () => {
  it("tem um único grupo Nota", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="movie" />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByRole("radio", { name: "Nota 5" })).toBeInTheDocument();
  });
});

describe("RatingForm por tipo", () => {
  it("experiência mostra a nota única", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="experience" />);
    expect(screen.queryByText(/ambiente/i)).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
  });
  it("restaurante mostra ambiente, comida e atendimento", () => {
    render(<RatingForm itemId="i" visitCount={1} kind="restaurant" />);
    for (const t of [/ambiente/i, /comida/i, /atendimento/i]) expect(screen.getAllByText(t).length).toBeGreaterThan(0);
  });
});
