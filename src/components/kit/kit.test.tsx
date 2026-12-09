import { render, screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import { describe, expect, it } from "vitest";
import { GlassIconLink } from "./glass-icon-link";
import { ListRow } from "./list-group";
import { PlaceCard } from "./place-card";
import { PosterCard } from "./poster-card";
import { PosterRow } from "./poster-row";
import { ViewToggle } from "./view-toggle";
import { SegmentedNav } from "./segmented-nav";
import { Shelf } from "./shelf";

describe("kit v2", () => {
  it("PosterRow mostra título, gênero · ano, nota e leva ao filme", () => {
    render(
      <ul>
        <PosterRow href="/filmes/7" title="Harry Potter e a Ordem da Fênix" meta="Aventura · 2007" imageUrl={null} score="nota 4,5" />
      </ul>,
    );
    const link = screen.getByRole("link", { name: /Harry Potter e a Ordem da Fênix/ });
    expect(link.getAttribute("href")).toBe("/filmes/7");
    expect(screen.getByText("Aventura · 2007")).toBeTruthy();
    expect(screen.getByText("nota 4,5")).toBeTruthy();
  });

  it("ViewToggle oferece a outra visualização", () => {
    const { rerender } = render(<ViewToggle view="shelves" listHref="?ver=lista" shelvesHref="?" />);
    expect(screen.getByRole("link", { name: "Ver em lista" }).getAttribute("href")).toBe("?ver=lista");
    rerender(<ViewToggle view="list" listHref="?ver=lista" shelvesHref="?" />);
    expect(screen.getByRole("link", { name: "Ver em prateleiras" }).getAttribute("href")).toBe("?");
  });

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
