import { render, screen } from "@testing-library/react";
import Home from "./page";

it("mostra o nome TwoDo", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "TwoDo" })).toBeInTheDocument();
});

it("mostra o botão Começar", () => {
  render(<Home />);
  expect(screen.getByRole("button", { name: "Começar" })).toBeInTheDocument();
});
