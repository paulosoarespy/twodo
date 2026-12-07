import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/actions/items", () => ({ setGoogleRating: vi.fn() }));

import { GoogleRatingField } from "./google-rating-field";

describe("GoogleRatingField", () => {
  it("sem nota mostra 'Sem nota do Google'", () => {
    render(<GoogleRatingField itemId="i1" rating={null} />);
    expect(screen.getByText("Sem nota do Google")).toBeInTheDocument();
  });

  it("com nota mostra 'Google 4,5'", () => {
    render(<GoogleRatingField itemId="i1" rating={4.5} />);
    expect(screen.getByText("Google 4,5")).toBeInTheDocument();
  });

  it("Editar abre o campo preenchido", () => {
    render(<GoogleRatingField itemId="i1" rating={4.5} />);
    fireEvent.click(screen.getByRole("button", { name: "Editar nota do Google" }));
    expect(screen.getByLabelText("Nota do Google")).toHaveValue("4,5");
  });
});
