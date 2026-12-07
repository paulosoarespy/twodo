import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RankingList } from "./ranking-list";

const item = (id: string, score: number) => ({
  id,
  title: `R${id}`,
  image_url: null,
  metadata: {},
  score,
});

describe("RankingList", () => {
  it("numera em sequência através dos tiers", () => {
    render(<RankingList items={[item("1", 4.8), item("2", 4.6), item("3", 3.2)] as never} />);
    const positions = screen.getAllByTestId("ranking-position").map((el) => el.textContent);
    expect(positions).toEqual(["1", "2", "3"]);
  });

  it("lista começa em start", () => {
    render(<RankingList items={[item("4", 3.5)] as never} start={3} />);
    expect(screen.getByTestId("ranking-position").textContent).toBe("4");
  });

  it("lista vazia com start não mostra convite", () => {
    render(<RankingList items={[]} start={3} />);
    expect(screen.queryByText(/Avalie um restaurante/)).toBeNull();
  });
});
