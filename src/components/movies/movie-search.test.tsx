import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/actions/movies", () => ({ addMovie: vi.fn(), addManualMovie: vi.fn(async () => ({})) }));
import { MovieSearch } from "./movie-search";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

async function search(text: string) {
  render(<MovieSearch />);
  await userEvent.type(screen.getByRole("searchbox", { name: "Buscar filme" }), text);
  await userEvent.click(screen.getByRole("button", { name: "Buscar" }));
}

describe("MovieSearch", () => {
  it("mostra ano e gêneros e a atribuição do TMDB", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              external_id: "10",
              title: "Filme user_a",
              image_url: null,
              metadata: { year: 2020, genres: ["Ação", "Comédia"], genre_ids: [], overview: null, tmdb_rating: null, runtime: null, original_title: null },
            },
          ],
        }),
      ),
    );
    await search("filme");
    expect(await screen.findByText("Filme user_a")).toBeInTheDocument();
    expect(screen.getByText("2020 · Ação, Comédia")).toBeInTheDocument();
    expect(screen.getByText(/não é endossado nem certificado pelo TMDB/)).toBeInTheDocument();
  });

  it("503 abre o cadastro manual", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: "Busca indisponível agora. Cadastre manualmente." }), { status: 503 }),
    );
    await search("filme");
    expect(await screen.findByText("Busca indisponível agora. Cadastre manualmente.")).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toBeInTheDocument();
  });
});
