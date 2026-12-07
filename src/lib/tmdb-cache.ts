import "server-only";
import { cacheLife } from "next/cache";
import { discoverByGenres, getMovie, searchMovies, trendingMovies } from "@/lib/tmdb";
import type { MovieResult } from "@/lib/movie-types";

export type Outcome<T> = { ok: true; value: T } | { ok: false };

/** Erros não atravessam o `use cache`; a falha volta como `{ ok: false }` e expira rápido. */
export async function cachedSearchMovies(q: string): Promise<{ ok: true; results: MovieResult[] } | { ok: false }> {
  "use cache";
  cacheLife("hours");
  try {
    return { ok: true, results: await searchMovies(q) };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}

export async function cachedMovie(id: number): Promise<Outcome<MovieResult | null>> {
  "use cache";
  cacheLife("days");
  try {
    return { ok: true, value: await getMovie(id) };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}

export async function cachedTrending(): Promise<Outcome<MovieResult[]>> {
  "use cache";
  cacheLife("days");
  try {
    return { ok: true, value: await trendingMovies() };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}

export async function cachedDiscover(genreIds: number[]): Promise<Outcome<MovieResult[]>> {
  "use cache";
  cacheLife("days");
  try {
    return { ok: true, value: await discoverByGenres(genreIds) };
  } catch {
    cacheLife("seconds");
    return { ok: false };
  }
}
