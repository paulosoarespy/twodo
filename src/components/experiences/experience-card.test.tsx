import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ExperienceCard } from "./experience-card";

const base = {
  id: "e1",
  title: "Nadar com golfinhos",
  favorite: false,
  metadata: { place: "Noronha" },
  score: null as number | null,
  done_count: 0,
};

describe("ExperienceCard", () => {
  it("mostra título, local e link para o detalhe", () => {
    render(<ExperienceCard experience={base} />);
    expect(screen.getByText("Nadar com golfinhos")).toBeInTheDocument();
    expect(screen.getByText("Noronha")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/experiencias/e1");
  });
  it("feito duas vezes, favorito e nota", () => {
    render(<ExperienceCard experience={{ ...base, done_count: 2, favorite: true, score: 4.5 }} />);
    expect(screen.getByText("Feito 2×")).toBeInTheDocument();
    expect(screen.getByLabelText("Favorito")).toBeInTheDocument();
    expect(screen.getByText("4,5")).toBeInTheDocument();
  });
});
