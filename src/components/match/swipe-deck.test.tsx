import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/actions/match", () => ({ swipeItem: vi.fn() }));

import { swipeItem } from "@/actions/match";
import { SwipeDeck } from "./swipe-deck";

const item = (id: string) => ({ id, title: `Item ${id}`, image_url: null, subtitle: null });

beforeEach(() => {
  vi.mocked(swipeItem).mockReset();
  vi.mocked(swipeItem).mockResolvedValue({ matched: false });
});

describe("SwipeDeck", () => {
  it("'Curti' grava like e mostra o próximo", async () => {
    render(<SwipeDeck kind="movie" items={[item("1"), item("2")]} />);
    expect(screen.getByRole("heading", { name: "Item 1" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Curti" }));
    expect(swipeItem).toHaveBeenCalledWith("1", "like");
    expect(await screen.findByRole("heading", { name: "Item 2" })).toBeInTheDocument();
  });

  it("seta para a esquerda passa", async () => {
    render(<SwipeDeck kind="movie" items={[item("1"), item("2")]} />);
    await userEvent.keyboard("{ArrowLeft}");
    expect(swipeItem).toHaveBeenCalledWith("1", "pass");
  });

  it("match abre o aviso", async () => {
    vi.mocked(swipeItem).mockResolvedValue({ matched: true });
    render(<SwipeDeck kind="movie" items={[item("1")]} />);
    await userEvent.click(screen.getByRole("button", { name: "Curti" }));
    expect(await screen.findByText("Deu match!")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver" })).toHaveAttribute("href", "/filmes/1");
  });

  it("erro devolve o card e mostra a mensagem", async () => {
    vi.mocked(swipeItem).mockResolvedValue({ error: "Esse item não está mais na lista." });
    render(<SwipeDeck kind="movie" items={[item("1"), item("2")]} />);
    await userEvent.click(screen.getByRole("button", { name: "Passo" }));
    expect(await screen.findByText("Esse item não está mais na lista.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Item 1" })).toBeInTheDocument());
  });

  it("fila vazia mostra o fim", () => {
    render(<SwipeDeck kind="movie" items={[]} />);
    expect(screen.getByText("Vocês já passaram por tudo. Novos itens aparecem aqui.")).toBeInTheDocument();
  });
});
