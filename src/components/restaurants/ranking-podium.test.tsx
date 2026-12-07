import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RankingPodium } from "./ranking-podium";

const item = (id: string, score: number) =>
  ({ id, title: `R${id}`, image_url: null, metadata: {}, score }) as never;

describe("RankingPodium", () => {
  it("pódio ordena 2-1-3", () => {
    render(<RankingPodium items={[item("a", 4.9), item("b", 4.5), item("c", 4.1)]} />);
    const pos = screen.getAllByTestId("podium-place").map((el) => el.dataset.position);
    expect(pos).toEqual(["2", "1", "3"]);
  });

  it("pódio com 1 item", () => {
    render(<RankingPodium items={[item("a", 4.9)]} />);
    const places = screen.getAllByTestId("podium-place");
    expect(places).toHaveLength(1);
    expect(places[0].dataset.position).toBe("1");
  });

  it("pódio vazio", () => {
    const { container } = render(<RankingPodium items={[]} />);
    expect(container.innerHTML).toBe("");
  });
});
