import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/restaurantes" }));

import { activeTab, BottomNav } from "./bottom-nav";

describe("activeTab", () => {
  it.each([
    ["/", "/"],
    ["/viagens/abc", "/"],
    ["/filmes/123", "/filmes"],
    ["/match", null],
    ["/perfil", null],
  ])("%s → %s", (path, tab) => {
    expect(activeTab(path)).toBe(tab);
  });
});

describe("BottomNav", () => {
  it("tem 4 links só com ícone e marca a aba atual", () => {
    render(<BottomNav />);
    expect(screen.getAllByRole("link")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "Restaurantes" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("link", { name: "Viagens" })).toBeNull();
    expect(screen.queryByText("Filmes")).toBeNull();
  });
});
