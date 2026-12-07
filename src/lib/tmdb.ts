import "server-only";
import type { MovieResult } from "./movie-types";

export type { MovieMeta, MovieResult } from "./movie-types";

const BASE = "https://api.themoviedb.org/3";
const POSTER = "https://image.tmdb.org/t/p/w342";

export class TmdbUnavailable extends Error {
  constructor(message = "TMDB indisponível") {
    super(message);
    this.name = "TmdbUnavailable";
  }
}

type RawMovie = {
  id: number;
  title?: string;
  original_title?: string;
  poster_path?: string | null;
  release_date?: string;
  overview?: string;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  vote_average?: number;
  vote_count?: number;
  runtime?: number | null;
};

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const key = process.env.TMDB_API_KEY?.trim();
  if (!key) throw new TmdbUnavailable("TMDB_API_KEY ausente");
  const url = new URL(BASE + path);
  url.searchParams.set("language", "pt-BR");
  url.searchParams.set("region", "BR");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  let res: Response;
  try {
    res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw new TmdbUnavailable();
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new TmdbUnavailable(`TMDB HTTP ${res.status}`);
  return (await res.json()) as T;
}

export async function getGenres(): Promise<Map<number, string>> {
  const data = await tmdb<{ genres: { id: number; name: string }[] }>("/genre/movie/list");
  return new Map((data?.genres ?? []).map((g) => [g.id, g.name]));
}

export function normalizeMovie(raw: RawMovie, genreNames: Map<number, string>): MovieResult {
  const genreIds = raw.genres?.map((g) => g.id) ?? raw.genre_ids ?? [];
  const genres = raw.genres?.map((g) => g.name) ?? genreIds.flatMap((id) => genreNames.get(id) ?? []);
  const year = raw.release_date ? Number(raw.release_date.slice(0, 4)) || null : null;
  const rated = (raw.vote_count ?? 0) > 0 && raw.vote_average != null;
  return {
    external_id: String(raw.id),
    title: (raw.title || raw.original_title || "Sem título").slice(0, 120),
    image_url: raw.poster_path ? `${POSTER}${raw.poster_path}` : null,
    metadata: {
      year,
      overview: raw.overview || null,
      genres,
      genre_ids: genreIds,
      tmdb_rating: rated ? Math.round(raw.vote_average! * 10) / 10 : null,
      runtime: raw.runtime ?? null,
      original_title: raw.original_title ?? null,
    },
  };
}

async function list(path: string, params: Record<string, string> = {}): Promise<MovieResult[]> {
  const [data, genres] = await Promise.all([
    tmdb<{ results: RawMovie[] }>(path, params),
    getGenres(),
  ]);
  return (data?.results ?? []).slice(0, 20).map((m) => normalizeMovie(m, genres));
}

export async function searchMovies(query: string): Promise<MovieResult[]> {
  return (await list("/search/movie", { query, include_adult: "false" })).slice(0, 10);
}

export async function getMovie(id: number): Promise<MovieResult | null> {
  const raw = await tmdb<RawMovie>(`/movie/${id}`);
  return raw ? normalizeMovie(raw, new Map()) : null;
}

export function trendingMovies(): Promise<MovieResult[]> {
  return list("/trending/movie/week");
}

export function discoverByGenres(genreIds: number[]): Promise<MovieResult[]> {
  return list("/discover/movie", {
    with_genres: genreIds.join("|"),
    sort_by: "popularity.desc",
    "vote_count.gte": "200",
    include_adult: "false",
  });
}
