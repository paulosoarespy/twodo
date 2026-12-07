import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RatingSummary } from "./rating-summary";
import type { Member } from "@/lib/members";

vi.mock("./rating-form", () => ({
  RatingForm: ({ onDone }: { onDone: (s: { revealed: boolean }) => void }) => (
    <button onClick={() => onDone({ revealed: true })}>salvar</button>
  ),
}));

import { RateButton } from "./rate-button";
import { fireEvent } from "@testing-library/react";

const member = (color: string | null): Member => ({
  id: "b",
  display_name: "user_b",
  shape: "hexagono",
  color,
});
const crit = { ambiente: 4, comida: 4, atendimento: 4 };

describe("RatingSummary", () => {
  it("mostra pendente sem nota", () => {
    render(
      <RatingSummary ratings={[]} pendingAuthors={[member("#ff0000")]} visitCount={1} externalRating={null} memberCount={2} />,
    );
    expect(screen.getByTestId("pending-author").textContent).toContain(
      "já avaliou · avalie para ver a nota",
    );
    expect(screen.getByText("–")).toBeTruthy();
    expect(screen.queryByText(/\d,\d/)).toBeNull();
  });

  it("nota na cor do autor", () => {
    render(
      <RatingSummary
        ratings={[{ author: member("#ff0000"), criteria: crit, updated_at: "" }]}
        pendingAuthors={[]}
        visitCount={1}
        externalRating={null}
        memberCount={2}
      />,
    );
    const score = screen.getByTestId("member-score");
    expect(score.style.color).toBe("rgb(255, 0, 0)");
    expect(screen.getByTestId("member-bar").style.width).toBe("80%");
  });

  it("quem já avaliou aparece com o personagem, sem a nota", () => {
    render(
      <RatingSummary
        ratings={[]}
        pendingAuthors={[member("#ff0000")]}
        visitCount={1}
        externalRating={null}
        memberCount={2}
      />,
    );
    const pending = screen.getByTestId("pending-author");
    expect(pending.querySelector('[data-testid="author-avatar"] path[fill="#FF0000"]')).not.toBeNull();
    expect(screen.queryByTestId("member-score")).toBeNull();
    expect(screen.queryByTestId("member-bar")).toBeNull();
  });

  it("sem cor usa --primary", () => {
    render(
      <RatingSummary
        ratings={[{ author: member(null), criteria: crit, updated_at: "" }]}
        pendingAuthors={[]}
        visitCount={1}
        externalRating={null}
        memberCount={2}
      />,
    );
    expect(screen.getByTestId("member-score").style.color).toBe("var(--primary)");
  });

  it("espaço com 1 membro", () => {
    render(
      <RatingSummary
        ratings={[{ author: member("#ff0000"), criteria: crit, updated_at: "" }]}
        pendingAuthors={[]}
        visitCount={1}
        externalRating={null}
        memberCount={1}
      />,
    );
    expect(screen.getAllByText("4,0").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("pending-author")).toBeNull();
  });
});

describe("RateButton", () => {
  it("mostra Notas reveladas! quando revela", () => {
    render(<RateButton itemId="i" visitCount={1} kind="restaurant" />);
    fireEvent.click(screen.getByText("Avaliar"));
    fireEvent.click(screen.getByText("salvar"));
    expect(screen.getByRole("status").textContent).toContain("Notas reveladas!");
  });
});

describe("RatingSummary de filme", () => {
  it("mostra a nota do TMDB e a nota de cada um", () => {
    render(
      <RatingSummary
        kind="movie"
        ratings={[{ author: member("#ff0000"), criteria: { nota: 4 }, updated_at: "" }]}
        pendingAuthors={[]}
        visitCount={1}
        externalRating={7.8}
        externalLabel="TMDB"
        memberCount={2}
      />,
    );
    expect(screen.getByText("TMDB")).toBeInTheDocument();
    expect(screen.getByText("7,8")).toBeInTheDocument();
    expect(screen.getByTestId("member-score")).toHaveTextContent("4,0");
  });
});
