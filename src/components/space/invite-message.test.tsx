import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { InviteMessage } from "./invite-message";

it("espaço cheio mostra a mensagem e não a cena de convite", () => {
  render(<InviteMessage kind="full" />);
  expect(screen.getByText("Este espaço já está completo")).toBeInTheDocument();
  expect(screen.queryByText(/te chamou/)).toBeNull();
});
