import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const markMatchesSeen = vi.fn(async (ids: string[]) => ({ ids }));
vi.mock("@/actions/match", () => ({ markMatchesSeen: (ids: string[]) => markMatchesSeen(ids) }));
import { UnseenMatches, resetUnseenForTests } from "./unseen-matches";

const me = { shape: "hexagono" as const, color: "#2563EB" };
const partner = { shape: "flor" as const, color: "#FF2FD0" };
const m = (id: string, title: string, kind: "movie" | "restaurant" | "experience" = "movie") => ({ id, title, image_url: null, kind });

afterEach(() => {
  markMatchesSeen.mockClear();
  resetUnseenForTests();
  cleanup();
});

describe("UnseenMatches", () => {
  it("um match: comemoração com o título", () => {
    render(<UnseenMatches items={[m("1", "Duna")]} me={me} partner={partner} />);
    expect(screen.getByRole("dialog", { name: "Deu match!" })).toBeInTheDocument();
    expect(screen.getByText("Vocês dois querem ver Duna.")).toBeInTheDocument();
    expect(screen.queryByText(/e mais/)).toBeNull();
  });

  it("três matches: uma tela só, com 'e mais 2 matches' e a lista", () => {
    render(<UnseenMatches items={[m("1", "Duna"), m("2", "Cantina", "restaurant"), m("3", "Trilha", "experience")]} me={me} partner={partner} />);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByText("e mais 2 matches")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cantina" })).toHaveAttribute("href", "/restaurantes/2");
    expect(screen.getByRole("link", { name: "Trilha" })).toHaveAttribute("href", "/experiencias/3");
  });

  it("fechar marca todos como vistos uma vez só", async () => {
    render(<UnseenMatches items={[m("1", "Duna"), m("2", "Cantina", "restaurant")]} me={me} partner={partner} />);
    await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(markMatchesSeen).toHaveBeenCalledTimes(1);
    expect(markMatchesSeen).toHaveBeenCalledWith(["1", "2"]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("abrir o item também marca como visto", async () => {
    render(<UnseenMatches items={[m("1", "Duna")]} me={me} partner={partner} />);
    await userEvent.click(screen.getByRole("link", { name: "Ver filme" }));
    expect(markMatchesSeen).toHaveBeenCalledWith(["1"]);
  });

  it("sem matches, nada aparece", () => {
    const { container } = render(<UnseenMatches items={[]} me={me} partner={partner} />);
    expect(container.innerHTML).toBe("");
  });

  it("já fechado nesta aba não reabre se a tela voltar com os mesmos itens", async () => {
    const { unmount } = render(<UnseenMatches items={[m("1", "Duna")]} me={me} partner={partner} />);
    await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
    unmount();
    render(<UnseenMatches items={[m("1", "Duna")]} me={me} partner={partner} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
