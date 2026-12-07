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
