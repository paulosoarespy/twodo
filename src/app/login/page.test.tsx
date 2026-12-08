import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LoginCard } from "./login-card";

vi.mock("@/actions/auth", () => ({ signInWithGoogle: vi.fn() }));

it("mostra a marca e o botão de entrar com Google", () => {
  render(<LoginCard next="/" />);
  expect(screen.getByRole("heading", { name: "TwoDo" })).toBeInTheDocument();
  const btn = screen.getByRole("button", { name: "Continuar com Google" });
  expect(btn).toBeInTheDocument();
  expect(btn.className).not.toContain("bg-primary");
});

it("mostra a mensagem de erro quando o login falha", () => {
  render(<LoginCard next="/" error />);
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Não foi possível entrar. Tente de novo.",
  );
});
