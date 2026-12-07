import "server-only";
import { timed } from "@/lib/timing";
import { favoriteGenreIds, spaceMovieIds } from "@/lib/movies";
import { cachedDiscover, cachedTrending } from "@/lib/tmdb-cache";
import { pickRecommendation } from "@/lib/recommendation";
import { todayISO } from "@/lib/format";
import type { MovieResult } from "@/lib/movie-types";

/** Filme do dia do espaço: gêneros preferidos, senão tendências da semana. */
async function getRecommendationImpl(spaceId: string): Promise<MovieResult | null> {
  const [{ tmdbIds, titles }, genres] = await Promise.all([spaceMovieIds(), favoriteGenreIds()]);
  const seed = `${spaceId}|${todayISO()}`;
  if (genres.length) {
    const found = await cachedDiscover(genres);
    const pick = found.ok ? pickRecommendation(found.value, tmdbIds, seed, titles) : null;
    if (pick) return pick;
  }
  const trending = await cachedTrending();
  return trending.ok ? pickRecommendation(trending.value, tmdbIds, seed, titles) : null;
}

export function getRecommendation(...args: Parameters<typeof getRecommendationImpl>) {
  return timed("getRecommendation", () => getRecommendationImpl(...args));
}
