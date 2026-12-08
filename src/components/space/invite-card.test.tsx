import { render, screen } from "@testing-library/react";
import { InviteCard } from "./invite-card";

it("leva para a tela de convidar", () => {
  render(<InviteCard me={{ shape: "hexagono", color: "#12B76A" }} />);
  expect(screen.getByRole("link", { name: /Chamar seu par/ })).toHaveAttribute("href", "/convidar");
});
