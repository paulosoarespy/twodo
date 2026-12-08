import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { PairCelebration } from "./pair-celebration";

const me = { shape: "hexagono" as const, color: "#12B76A", display_name: "user_a" };
const partner = { shape: "flor" as const, color: "#FF7A1A", display_name: "user_b" };
const KEY = "twodo:par-celebrado:s1";

beforeEach(() => localStorage.clear());

describe("PairCelebration", () => {
  it("com par e sem a chave, comemora e grava ao começar", async () => {
    render(<PairCelebration spaceId="s1" me={me} partner={partner} />);
    expect(await screen.findByText("Agora é a dois")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Começar" }));
    expect(localStorage.getItem(KEY)).not.toBeNull();
    expect(screen.queryByText("Agora é a dois")).toBeNull();
  });

  it("com a chave, não mostra nada", () => {
    localStorage.setItem(KEY, "1");
    const { container } = render(<PairCelebration spaceId="s1" me={me} partner={partner} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("sem par, não mostra nada", () => {
    const { container } = render(<PairCelebration spaceId="s1" me={me} partner={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});
