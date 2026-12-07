import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { OnboardingForm } from "./onboarding-form";

vi.mock("@/actions/profile", () => ({ saveProfile: vi.fn() }));

it("mostra nome, 12 ícones e 8 cores", () => {
  render(<OnboardingForm next="/" />);
  expect(screen.getByLabelText("Nome")).toBeInTheDocument();
  expect(screen.getAllByRole("radio", { name: /^Ícone / })).toHaveLength(12);
  for (const name of ["Azul", "Rosa", "Verde", "Laranja", "Roxo", "Amarelo", "Ciano", "Vermelho"]) {
    expect(screen.getByRole("radio", { name })).toBeInTheDocument();
  }
});

it("a prévia muda para a cor escolhida", () => {
  render(<OnboardingForm next="/" />);
  fireEvent.click(screen.getByRole("radio", { name: "Rosa" }));
  const preview = screen.getByTestId("preview");
  expect(preview.style.getPropertyValue("--user-500")).toBe("#FF2FD0");
  expect(preview.style.getPropertyValue("--primary")).toBe("#FF2FD0");
});
