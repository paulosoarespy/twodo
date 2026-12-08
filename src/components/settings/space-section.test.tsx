import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Member } from "@/lib/members";
import { SpaceSection } from "./space-section";

vi.mock("@/actions/settings", () => ({ leaveSpace: vi.fn(), removePartner: vi.fn(), deleteAccount: vi.fn() }));

const a: Member = { id: "a", display_name: "user_a", shape: "flor", color: "#FF2FD0" };
const b: Member = { id: "b", display_name: "user_b", shape: "gota", color: "#2563EB" };

describe("SpaceSection", () => {
  it("dona vê Remover no par e o selo de dona", () => {
    render(<SpaceSection members={[a, b]} viewerId="a" ownerId="a" />);
    expect(screen.getByRole("button", { name: "Remover user_b" })).toBeTruthy();
    expect(screen.getByText("dona")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sair do espaço" })).toBeTruthy();
  });

  it("quem não é dona não vê Remover", () => {
    render(<SpaceSection members={[a, b]} viewerId="b" ownerId="a" />);
    expect(screen.queryByRole("button", { name: /Remover/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Sair do espaço" })).toBeTruthy();
  });

  it("sozinha: sem Sair, com Chamar seu par", () => {
    render(<SpaceSection members={[a]} viewerId="a" ownerId="a" />);
    expect(screen.queryByRole("button", { name: "Sair do espaço" })).toBeNull();
    expect(screen.getByRole("link", { name: /Chamar seu par/ }).getAttribute("href")).toBe("/convidar");
  });
});
