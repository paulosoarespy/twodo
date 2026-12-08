import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const joinSpace = vi.fn(async () => ({}));
vi.mock("@/actions/space", () => ({ createSpace: vi.fn(), joinSpace: (...a: unknown[]) => joinSpace(...(a as [])) }));

import { JoinSpaceForm } from "./space-forms";

describe("JoinSpaceForm", () => {
  it("envia o código já normalizado", async () => {
    render(<JoinSpaceForm />);
    await userEvent.type(screen.getByLabelText("Código do convite"), "k7p m2q");
    await userEvent.click(screen.getByRole("button", { name: "Entrar no espaço" }));
    const form = joinSpace.mock.calls[0] as unknown as [unknown, FormData];
    expect(form[1].get("code")).toBe("K7PM2Q");
  });
});
