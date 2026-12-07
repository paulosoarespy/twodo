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
  icon: null,
  color,
});
const crit = { ambiente: 4, comida: 4, atendimento: 4 };

describe("RatingSummary", () => {
  it("mostra pendente sem nota", () => {
    render(
      <RatingSummary ratings={[]} pendingAuthors={[member("#ff0000")]} visitCount={1} googleRating={null} memberCount={2} />,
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
        googleRating={null}
        memberCount={2}
      />,
    );
    const score = screen.getByTestId("member-score");
    expect(score.style.color).toBe("rgb(255, 0, 0)");
    expect(screen.getByTestId("member-bar").style.width).toBe("80%");
  });

  it("sem cor usa --primary", () => {
    render(
      <RatingSummary
        ratings={[{ author: member(null), criteria: crit, updated_at: "" }]}
        pendingAuthors={[]}
        visitCount={1}
        googleRating={null}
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
        googleRating={null}
        memberCount={1}
      />,
    );
    expect(screen.getAllByText("4,0").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("pending-author")).toBeNull();
  });
});

describe("RateButton", () => {
  it("mostra Notas reveladas! quando revela", () => {
    render(<RateButton itemId="i" visitCount={1} />);
    fireEvent.click(screen.getByText("Avaliar"));
    fireEvent.click(screen.getByText("salvar"));
    expect(screen.getByRole("status").textContent).toContain("Notas reveladas!");
  });
});
