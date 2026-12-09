import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { EntryList, type EntryView } from "./entry-list";

const userA = { id: "a", display_name: "user_a", shape: "hexagono" as const, color: "#2563EB" };
const userB = { id: "b", display_name: "user_b", shape: "flor" as const, color: "#FF2FD0" };
const entry = (over: Partial<EntryView> = {}): EntryView => ({
  id: "e1",
  date: "2026-12-05",
  negative: false,
  author: userB,
  commenters: [],
  note: null,
  dish: null,
  photo_count: 0,
  cover_url: null,
  ...over,
});

describe("EntryList", () => {
  it("cada visita abre a tela dela, com data, prévia, quem comentou e as fotos", () => {
    render(
      <EntryList
        itemId="r1"
        entries={[entry({ commenters: [userB, userA], dish: "Lasanha", note: "Muito bom", photo_count: 3, cover_url: "https://x/c.webp" })]}
      />,
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", "/restaurantes/r1/visitas/e1");
    expect(screen.getByText("05/12/2026")).toBeInTheDocument();
    expect(screen.getByText("Lasanha · Muito bom")).toBeInTheDocument();
    expect(screen.getByText("3 fotos")).toBeInTheDocument();
    const avatars = screen.getAllByTestId("author-avatar");
    expect(avatars).toHaveLength(2);
    expect(avatars[0].querySelector('path[fill="#FF2FD0"]')).not.toBeNull();
    expect(screen.getByRole("img", { name: "Foto da visita" })).toHaveAttribute("src", "https://x/c.webp");
  });

  it("sem comentário, mostra quem registrou", () => {
    render(<EntryList itemId="r1" entries={[entry()]} />);
    expect(screen.getAllByTestId("author-avatar")).toHaveLength(1);
  });

  it("filme e experiência abrem a rota deles", () => {
    const { unmount } = render(<EntryList itemId="m1" kind="movie" entries={[entry()]} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/filmes/m1/sessoes/e1");
    unmount();
    render(<EntryList itemId="x1" kind="experience" entries={[entry()]} />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/experiencias/x1/registros/e1");
  });

  it("visita negativa tem o selo", () => {
    render(<EntryList itemId="r1" entries={[entry({ negative: true })]} />);
    expect(screen.getByText("Ponto negativo")).toBeInTheDocument();
  });

  it("lista vazia", () => {
    render(<EntryList itemId="r1" entries={[]} />);
    expect(screen.getByText("Nenhuma visita ainda")).toBeInTheDocument();
  });
});
