import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/actions/match", () => ({ swipeItem: vi.fn() }));

import { swipeItem } from "@/actions/match";
import { SwipeDeck } from "./swipe-deck";

const pair = {
  me: { shape: "hexagono" as const, color: "#12B76A" },
  partner: { shape: "flor" as const, color: "#FF7A1A" },
};
const item = (id: string) => ({ id, title: `Item ${id}`, image_url: null, subtitle: null });

beforeEach(() => {
  vi.mocked(swipeItem).mockReset();
  vi.mocked(swipeItem).mockResolvedValue({ matched: false });
});

describe("SwipeDeck", () => {
  it("'Quero' grava like e mostra o próximo", async () => {
    render(<SwipeDeck {...pair} kind="movie" items={[item("1"), item("2")]} />);
    expect(screen.getByRole("heading", { name: "Item 1" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Quero" }));
    expect(swipeItem).toHaveBeenCalledWith("1", "like");
    expect(await screen.findByRole("heading", { name: "Item 2" })).toBeInTheDocument();
  });

  it("seta para a esquerda passa", async () => {
    render(<SwipeDeck {...pair} kind="movie" items={[item("1"), item("2")]} />);
    await userEvent.keyboard("{ArrowLeft}");
    expect(swipeItem).toHaveBeenCalledWith("1", "pass");
  });

  it("match abre o aviso", async () => {
    vi.mocked(swipeItem).mockResolvedValue({ matched: true });
    render(<SwipeDeck {...pair} kind="movie" items={[item("1")]} />);
    await userEvent.click(screen.getByRole("button", { name: "Quero" }));
    expect(await screen.findByText("Deu match!")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver filme" })).toHaveAttribute("href", "/filmes/1");
  });

  it("erro devolve o card e mostra a mensagem", async () => {
    vi.mocked(swipeItem).mockResolvedValue({ error: "Esse item não está mais na lista." });
    render(<SwipeDeck {...pair} kind="movie" items={[item("1"), item("2")]} />);
    await userEvent.click(screen.getByRole("button", { name: "Passar" }));
    expect(await screen.findByText("Esse item não está mais na lista.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Item 1" })).toBeInTheDocument());
  });

  it("fila vazia mostra o fim", () => {
    render(<SwipeDeck {...pair} kind="movie" items={[]} />);
    expect(screen.getByText("Vocês já passaram por tudo. Novos itens aparecem aqui.")).toBeInTheDocument();
  });
});
