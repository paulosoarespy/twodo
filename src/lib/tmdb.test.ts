import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getMovie, searchMovies, TmdbUnavailable } from "./tmdb";

const genres = { genres: [{ id: 28, name: "Ação" }, { id: 35, name: "Comédia" }] };

function mockTmdb(routes: Record<string, { body: unknown; status?: number }>) {
  const fn = vi.fn(async (url: string | URL) => {
    const u = new URL(url.toString());
    const hit = Object.entries(routes).find(([path]) => u.pathname.endsWith(path));
    if (!hit) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify(hit[1].body), { status: hit[1].status ?? 200 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const movie = {
  id: 10,
  title: "Filme user_a",
  original_title: "Original",
  poster_path: "/abc.jpg",
  release_date: "2020-05-01",
  overview: "Sinopse",
  genre_ids: [28, 35],
  vote_average: 7.84,
  vote_count: 10,
};

beforeEach(() => vi.stubEnv("TMDB_API_KEY", "tok"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("searchMovies", () => {
  it("manda o token e pt-BR e normaliza o resultado", async () => {
    const fn = mockTmdb({ "/search/movie": { body: { results: [movie] } }, "/genre/movie/list": { body: genres } });
    const [r] = await searchMovies("filme");
    const call = fn.mock.calls.find(([u]) => u.toString().includes("/search/movie"))!;
    const init = (call as unknown as [string, RequestInit])[1];
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer tok");
    expect(new URL(call[0].toString()).searchParams.get("language")).toBe("pt-BR");
    expect(r).toEqual({
      external_id: "10",
      title: "Filme user_a",
      image_url: "https://image.tmdb.org/t/p/w342/abc.jpg",
      metadata: {
        year: 2020,
        overview: "Sinopse",
        genres: ["Ação", "Comédia"],
        genre_ids: [28, 35],
        tmdb_rating: 7.8,
        runtime: null,
        original_title: "Original",
      },
    });
  });

  it("sem pôster, sem data e sem votos", async () => {
    mockTmdb({
      "/search/movie": { body: { results: [{ ...movie, poster_path: null, release_date: "", vote_count: 0, vote_average: 0 }] } },
      "/genre/movie/list": { body: genres },
    });
    const [r] = await searchMovies("filme");
    expect(r.image_url).toBeNull();
    expect(r.metadata.year).toBeNull();
    expect(r.metadata.tmdb_rating).toBeNull();
  });

  it("sem chave → TmdbUnavailable", async () => {
    vi.stubEnv("TMDB_API_KEY", "");
    await expect(searchMovies("x")).rejects.toBeInstanceOf(TmdbUnavailable);
  });

  it("HTTP 500 → TmdbUnavailable", async () => {
    mockTmdb({ "/search/movie": { body: {}, status: 500 }, "/genre/movie/list": { body: genres } });
    await expect(searchMovies("x")).rejects.toBeInstanceOf(TmdbUnavailable);
  });
});

describe("getMovie", () => {
  it("404 → null", async () => {
    mockTmdb({});
    expect(await getMovie(99)).toBeNull();
  });

  it("detalhes com runtime e gêneros por nome", async () => {
    mockTmdb({ "/movie/10": { body: { ...movie, genre_ids: undefined, genres: genres.genres, runtime: 120 } } });
    const r = await getMovie(10);
    expect(r?.metadata.runtime).toBe(120);
    expect(r?.metadata.genres).toEqual(["Ação", "Comédia"]);
    expect(r?.metadata.genre_ids).toEqual([28, 35]);
  });
});

describe("timeout", () => {
  it("fetch abortado → TmdbUnavailable e usa signal", async () => {
    let signal: unknown;
    const fn = vi.fn(async (_u: string, init?: RequestInit) => {
      signal = init?.signal;
      throw new DOMException("timeout", "TimeoutError");
    });
    vi.stubGlobal("fetch", fn);
    await expect(getMovie(1)).rejects.toBeInstanceOf(TmdbUnavailable);
    expect(signal).toBeInstanceOf(AbortSignal);
  });
});
