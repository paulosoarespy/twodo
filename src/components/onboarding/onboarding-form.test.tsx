import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { OnboardingForm } from "./onboarding-form";

vi.mock("@/actions/profile", () => ({ saveProfile: vi.fn() }));

it("mostra nome, 6 formas e 8 cores", () => {
  render(<OnboardingForm next="/" />);
  expect(screen.getByLabelText("Nome")).toBeInTheDocument();
  for (const name of ["Hexágono", "Flor", "Círculo", "Quadrado", "Triângulo", "Gota"]) {
    expect(screen.getByRole("radio", { name })).toBeInTheDocument();
  }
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

it("a prévia mostra o personagem na forma e cor escolhidas", () => {
  render(<OnboardingForm next="/" />);
  fireEvent.click(screen.getByRole("radio", { name: "Gota" }));
  fireEvent.click(screen.getByRole("radio", { name: "Verde" }));
  const avatar = screen.getByTestId("preview-avatar");
  expect(avatar.querySelector('path[fill="var(--primary)"]')).not.toBeNull();
  expect(avatar.getAttribute("data-shape")).toBe("gota");
  expect(screen.getByTestId("preview").style.getPropertyValue("--user-500")).toBe("#12B76A");
});

it("no perfil começa com os valores atuais", () => {
  render(
    <OnboardingForm
      next="/"
      mode="profile"
      initial={{ display_name: "user_b", shape: "flor", color: "#FF2FD0" }}
    />,
  );
  expect(screen.getByLabelText("Nome")).toHaveValue("user_b");
  expect(screen.getByRole("radio", { name: "Flor" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Rosa" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
});

it("a cor escolhida fica marcada sem borda preta", () => {
  render(<OnboardingForm next="/" />);
  const azul = screen.getByRole("radio", { name: "Azul" });
  expect(azul).toBeChecked();
  expect(azul.closest("label")!.className).not.toContain("ring-foreground");
});
