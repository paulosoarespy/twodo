import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Member } from "@/lib/members";
import { authorColor } from "@/lib/theme";
import { CoupleScore } from "./couple-score";
import { DetailHero } from "./detail-hero";

const lia: Member = { id: "a", display_name: "Lia", shape: "hexagono", color: "#2563EB" };
const teo: Member = { id: "b", display_name: "Téo", shape: "flor", color: "#FF2FD0" };

const rgb = (hex: string) => {
  const el = document.createElement("span");
  el.style.color = hex;
  return el.style.color;
};

describe("CoupleScore", () => {
  it("mostra a média com vírgula e cada nome na cor do autor", () => {
    render(
      <CoupleScore
        average={4.8}
        ratings={[
          { author: lia, score: 5 },
          { author: teo, score: 4.6 },
        ]}
      />,
    );
    expect(screen.getByText("4,8")).toBeTruthy();
    expect(screen.getByText("Lia").style.color).toBe(rgb(authorColor(lia.color)));
    expect(screen.getByText("Téo").style.color).toBe(rgb(authorColor(teo.color)));
  });

  it("com uma nota só, espera a do par", () => {
    render(<CoupleScore average={null} ratings={[{ author: lia, score: 5 }]} waitingFor={[teo]} />);
    expect(screen.getByText("esperando a nota de Téo")).toBeTruthy();
  });

  it("sem notas não renderiza", () => {
    const { container } = render(<CoupleScore average={null} ratings={[]} />);
    expect(container.innerHTML).toBe("");
  });
});

describe("DetailHero", () => {
  it("o voltar leva para a lista", () => {
    render(<DetailHero imageUrl={null} backHref="/filmes?lista=want" title="Amélie" meta="2001" chips={null} actions={null} />);
    expect(screen.getByRole("link", { name: "Voltar" }).getAttribute("href")).toBe("/filmes?lista=want");
  });
});
