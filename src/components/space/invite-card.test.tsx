import { render, screen } from "@testing-library/react";
import { InviteCard } from "./invite-card";

it("mostra o link do convite e o botão de copiar", () => {
  render(<InviteCard url="https://twodo.paulosoarespy.com/convite/ABC234" code="ABC234" />);
  expect(screen.getByText("https://twodo.paulosoarespy.com/convite/ABC234")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Copiar convite" })).toBeInTheDocument();
});
