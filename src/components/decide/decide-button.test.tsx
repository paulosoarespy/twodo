import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DecideButton } from "./decide-button";

const item = (id: string) => ({ id, title: `Item ${id}`, image_url: null });

describe("DecideButton", () => {
  it("não aparece sem itens", () => {
    const { container } = render(<DecideButton items={[]} kind="movie" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("com um item sorteia ele, sem 'Sortear outro'", async () => {
    render(<DecideButton items={[item("1")]} kind="movie" />);
    await userEvent.click(screen.getByRole("button", { name: "Decide por nós" }));
    expect(await screen.findByText("Filme para hoje")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Item 1" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sortear outro" })).toBeNull();
    expect(screen.getByRole("link", { name: "Ver" })).toHaveAttribute("href", "/filmes/1");
  });

  it("'Sortear outro' troca o item", async () => {
    render(<DecideButton items={[item("1"), item("2"), item("3")]} kind="restaurant" />);
    await userEvent.click(screen.getByRole("button", { name: "Decide por nós" }));
    expect(await screen.findByText("Restaurante para hoje")).toBeInTheDocument();
    const first = (await screen.findByRole("heading", { name: /^Item / })).textContent;
    await userEvent.click(screen.getByRole("button", { name: "Sortear outro" }));
    const second = (await screen.findByRole("heading", { name: /^Item / })).textContent;
    expect(second).not.toBe(first);
  });
});

describe("DecideButton ao fechar", () => {
  it("fechar no meio da animação limpa o intervalo do sorteio", async () => {
    const { vi } = await import("vitest");
    const { fireEvent } = await import("@testing-library/react");
    vi.useFakeTimers();
    const set = vi.spyOn(globalThis, "setInterval");
    const clear = vi.spyOn(globalThis, "clearInterval");
    try {
      render(<DecideButton items={[item("1"), item("2"), item("3")]} kind="movie" />);
      fireEvent.click(screen.getByRole("button", { name: "Decide por nós" }));
      vi.advanceTimersByTime(150);
      const id = set.mock.results.at(-1)?.value;
      expect(id).toBeDefined();
      expect(clear).not.toHaveBeenCalledWith(id);
      fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
      // Sem avançar o relógio: o intervalo já tem que ter sido limpo.
      expect(clear).toHaveBeenCalledWith(id);
    } finally {
      set.mockRestore();
      clear.mockRestore();
      vi.useRealTimers();
    }
  });
});
