import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/savings", () => ({ addContribution: vi.fn(async () => ({})), deleteContribution: vi.fn() }));

import { SavingsCard } from "./savings-card";
import { savingsSummary, type Contribution } from "@/lib/savings";
import type { Member } from "@/lib/members";

const a = { id: "a", display_name: "user_a", shape: "circulo", color: "#2563EB" } as Member;
const b = { id: "b", display_name: "user_b", shape: "circulo", color: "#FF2FD0" } as Member;
const contributions: Contribution[] = [
  { id: "c1", author: a, amount_cents: 30000, date: "2026-12-05", note: null },
  { id: "c2", author: b, amount_cents: 20000, date: "2026-12-04", note: "férias" },
];
const summary = (goal: number | null) =>
  savingsSummary(
    goal,
    contributions.map((c) => ({ author_id: c.author.id, amount_cents: c.amount_cents })),
    [a, b],
  );
const norm = (s: string | null) => s?.replace(/\s/g, " ");

describe("SavingsCard", () => {
  it("com meta mostra guardado de quanto e 50%", () => {
    render(<SavingsCard tripId="t1" today="2026-12-07" viewerId="a" summary={summary(100000)} contributions={contributions} />);
    expect(norm(screen.getByText(/^Guardado/).textContent)).toBe("Guardado R$ 500,00 de R$ 1.000,00");
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /user_a: R\$\s300,00 \(30%\)/ })).toBeInTheDocument();
  });

  it("só os próprios aportes têm botão de apagar", () => {
    render(<SavingsCard tripId="t1" today="2026-12-07" viewerId="a" summary={summary(100000)} contributions={contributions} />);
    expect(screen.getAllByRole("button", { name: "Apagar aporte" })).toHaveLength(1);
  });

  it("sem meta mostra 'Quanto guardamos' sem percentual", () => {
    render(<SavingsCard tripId="t1" today="2026-12-07" viewerId="a" summary={summary(null)} contributions={contributions} />);
    expect(screen.getByRole("heading", { name: "Quanto guardamos" })).toBeInTheDocument();
    expect(screen.queryByText(/%$/)).toBeNull();
  });

  it("meta atingida mostra o selo", () => {
    render(<SavingsCard tripId="t1" today="2026-12-07" viewerId="a" summary={summary(40000)} contributions={contributions} />);
    expect(screen.getByText("Meta atingida!")).toBeInTheDocument();
  });

  it("formulário de guardar dinheiro", () => {
    render(<SavingsCard tripId="t1" today="2026-12-07" viewerId="a" summary={summary(null)} contributions={[]} />);
    expect(screen.getByRole("button", { name: "Guardar dinheiro" })).toBeInTheDocument();
  });
});

describe("SavingsCard com erro ao apagar", () => {
  it("mostra a mensagem do servidor num alerta", async () => {
    const { deleteContribution } = await import("@/actions/savings");
    vi.mocked(deleteContribution).mockResolvedValueOnce({ error: "Só quem guardou pode apagar." });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<SavingsCard tripId="t1" today="2026-12-07" viewerId="a" summary={summary(100000)} contributions={contributions} />);
    await userEvent.click(screen.getAllByRole("button", { name: "Apagar aporte" })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Só quem guardou pode apagar.");
  });
});
