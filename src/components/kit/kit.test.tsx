import { render, screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import { describe, expect, it } from "vitest";
import { GlassIconLink } from "./glass-icon-link";
import { ListRow } from "./list-group";
import { PlaceCard } from "./place-card";
import { PosterCard } from "./poster-card";
import { SegmentedNav } from "./segmented-nav";
import { Shelf } from "./shelf";

describe("kit v2", () => {
  it("Shelf sem itens não renderiza nada", () => {
    const { container } = render(<Shelf title="Quero ver">{[]}</Shelf>);
    expect(container.innerHTML).toBe("");
  });

  it("SegmentedNav marca o item atual", () => {
    render(
      <SegmentedNav
        label="Listas"
        items={[
          { href: "?lista=want", label: "Quero ver", current: false },
          { href: "?lista=done", label: "Já vimos", current: true },
          { href: "?lista=favorite", label: "Favoritos", current: false },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Já vimos" }).getAttribute("aria-current")).toBe("page");
  });

  it("PosterCard sem imagem usa o placeholder e corta o título em 2 linhas", () => {
    const { container } = render(
      <PosterCard href="/filmes/1" title="Um título bem comprido" meta="Drama" imageUrl={null} />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByTestId("poster-placeholder")).toBeTruthy();
    expect(screen.getByText("Um título bem comprido").className).toContain("line-clamp-2");
  });

  it("PlaceCard mostra a categoria", () => {
    render(<PlaceCard href="/restaurantes/1" title="Kintaro" meta="Liberdade" imageUrl={null} kind="restaurant" />);
    expect(screen.getByText("Restaurantes")).toBeTruthy();
  });

  it("GlassIconLink é de vidro e tem nome", () => {
    render(<GlassIconLink href="/filmes/novo" label="Adicionar filme" icon={Plus} />);
    expect(screen.getByRole("link", { name: "Adicionar filme" }).className).toContain("glass");
  });

  it("ListRow destrutiva fica vermelha", () => {
    render(<ListRow title="Apagar" destructive />);
    expect(screen.getByText("Apagar").closest("[data-slot=list-row]")?.className).toContain("text-destructive");
  });
});
