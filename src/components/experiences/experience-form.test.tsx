import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/experiences", () => ({
  addExperience: vi.fn(async () => ({ error: "Dê um nome à experiência." })),
}));

import { ExperienceForm } from "./experience-form";

describe("ExperienceForm", () => {
  it("mostra o erro devolvido pela ação", async () => {
    render(<ExperienceForm />);
    await userEvent.type(screen.getByLabelText("Nome"), " ");
    await userEvent.click(screen.getByRole("button", { name: "Quero fazer" }));
    expect(await screen.findByText("Dê um nome à experiência.")).toBeInTheDocument();
  });
});
