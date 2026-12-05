import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { OnboardingForm } from "./onboarding-form";

vi.mock("@/actions/profile", () => ({ saveProfile: vi.fn() }));

it("mostra nome, 12 ícones e 8 cores", () => {
  render(<OnboardingForm next="/" />);
  expect(screen.getByLabelText("Nome")).toBeInTheDocument();
  expect(screen.getAllByRole("radio", { name: /^Ícone / })).toHaveLength(12);
  expect(screen.getAllByRole("radio", { name: /^Cor / })).toHaveLength(8);
});

it("a prévia muda para a cor escolhida", () => {
  render(<OnboardingForm next="/" />);
  fireEvent.click(screen.getByRole("radio", { name: "Cor #FF97D2" }));
  const preview = screen.getByTestId("preview");
  expect(preview.style.getPropertyValue("--primary")).toMatch(/^oklch\(/);
  expect(preview.style.getPropertyValue("--primary-foreground")).toBe("oklch(0.205 0 0)");
});
