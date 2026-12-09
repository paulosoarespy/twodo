import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const quickAddMovie = vi.fn();
vi.mock("@/actions/movies", () => ({
  quickAddMovie: (...a: unknown[]) => quickAddMovie(...a),
  addManualMovie: vi.fn(async () => ({})),
}));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
import { MovieSearch } from "./movie-search";
import type { MovieResult } from "@/lib/movie-types";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const meta = { genre_ids: [], overview: null, tmdb_rating: null, runtime: null, original_title: null };
const film = (id: string, title: string, year = 2020, genres = ["Ação", "Comédia"]): MovieResult => ({
  external_id: id,
  title,
  image_url: null,
  metadata: { ...meta, year, genres },
});

beforeEach(() => {
  quickAddMovie.mockReset();
  push.mockReset();
});
afterEach(() => {
  fetchMock.mockReset();
  vi.useRealTimers();
});

const box = () => screen.getByRole("searchbox", { name: "Buscar filme" });

describe("MovieSearch", () => {
  it("busca enquanto digita e mostra ano, gêneros e a atribuição do TMDB", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ results: [film("10", "Filme user_a")] })));
    render(<MovieSearch />);
    await userEvent.type(box(), "filme");
    expect(await screen.findByText("Filme user_a")).toBeInTheDocument();
    expect(screen.getByText("2020 · Ação, Comédia")).toBeInTheDocument();
    expect(screen.getByText(/não é endossado nem certificado pelo TMDB/)).toBeInTheDocument();
  });

  it("503 abre o cadastro manual", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: "Busca indisponível agora. Cadastre manualmente." }), { status: 503 }),
    );
    render(<MovieSearch />);
    await userEvent.type(box(), "filme");
    expect(await screen.findByText("Busca indisponível agora. Cadastre manualmente.")).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toBeInTheDocument();
  });

  it("sem texto mostra Em alta; ao digitar some e busca uma vez depois de 300 ms", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ results: [] })));
    render(<MovieSearch trending={[film("1", "Em alta user_a")]} />);
    expect(screen.getByRole("heading", { name: "Em alta" })).toBeInTheDocument();
    expect(screen.getByText("Em alta user_a")).toBeInTheDocument();

    fireEvent.change(box(), { target: { value: "m" } });
    fireEvent.change(box(), { target: { value: "ma" } });
    expect(screen.queryByRole("heading", { name: "Em alta" })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("q=ma");

    fireEvent.change(box(), { target: { value: "" } });
    expect(screen.getByRole("heading", { name: "Em alta" })).toBeInTheDocument();
  });

  it("sem tendências, não mostra o título Em alta", () => {
    render(<MovieSearch trending={[]} />);
    expect(screen.queryByRole("heading", { name: "Em alta" })).toBeNull();
    expect(screen.getByText("Cadastrar manualmente")).toBeInTheDocument();
  });

  it("Quero ver adiciona uma vez só, vira check e não sai da busca", async () => {
    let resolve: (v: unknown) => void = () => {};
    quickAddMovie.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<MovieSearch trending={[film("603", "Matrix")]} />);
    const button = screen.getByRole("button", { name: "Quero ver Matrix" });
    await userEvent.click(button);
    await userEvent.click(button);
    expect(quickAddMovie).toHaveBeenCalledTimes(1);
    expect(quickAddMovie).toHaveBeenCalledWith(603, "want");
    expect(screen.getByText("Na lista")).toBeInTheDocument();
    await act(async () => resolve({ id: "m9" }));
    expect(screen.getByRole("link", { name: /Matrix/ })).toHaveAttribute("href", "/filmes/m9");
    expect(push).not.toHaveBeenCalled();
  });

  it("filme que já está na lista aparece com o check e o link", () => {
    render(<MovieSearch trending={[film("603", "Matrix")]} inList={{ "603": "m1" }} />);
    expect(screen.getByText("Na lista")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Quero ver Matrix" })).toBeNull();
    expect(screen.getByRole("link", { name: /Matrix/ })).toHaveAttribute("href", "/filmes/m1");
  });

  it("erro ao adicionar devolve o botão e mostra a mensagem", async () => {
    quickAddMovie.mockResolvedValue({ error: "Busca indisponível agora." });
    render(<MovieSearch trending={[film("603", "Matrix")]} />);
    await userEvent.click(screen.getByRole("button", { name: "Quero ver Matrix" }));
    expect(await screen.findByText("Busca indisponível agora.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quero ver Matrix" })).toBeInTheDocument();
  });

  it("falha de rede ao adicionar volta o botão com aviso, sem derrubar a tela", async () => {
    quickAddMovie.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<MovieSearch trending={[film("603", "Matrix")]} />);
    await userEvent.click(screen.getByRole("button", { name: "Quero ver Matrix" }));
    expect(await screen.findByText("Sem conexão. Tente de novo.")).toBeInTheDocument();
    quickAddMovie.mockResolvedValue({ id: "m3" });
    await userEvent.click(screen.getByRole("button", { name: "Quero ver Matrix" }));
    expect(quickAddMovie).toHaveBeenCalledTimes(2);
  });

  it("Em alta ainda carregando não segura o campo de busca", () => {
    render(<MovieSearch trending={new Promise<never>(() => {})} />);
    expect(box()).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Em alta" })).toBeNull();
  });

  it("Em alta chega depois, por promessa", async () => {
    const trending = Promise.resolve([film("1", "Depois user_a")]);
    await act(async () => {
      render(<MovieSearch trending={trending} />);
    });
    expect(await screen.findByText("Depois user_a")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Em alta" })).toBeInTheDocument();
  });

  it("tocar no filme fora da lista adiciona em Quero ver e abre a tela dele", async () => {
    quickAddMovie.mockResolvedValue({ id: "m2" });
    render(<MovieSearch trending={[film("7", "Duna")]} />);
    await userEvent.click(screen.getByRole("button", { name: "Abrir Duna" }));
    expect(quickAddMovie).toHaveBeenCalledWith(7, "want");
    expect(push).toHaveBeenCalledWith("/filmes/m2");
  });
});
