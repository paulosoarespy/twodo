import "server-only";
import { favoriteGenreIds, spaceMovieIds } from "@/lib/movies";
import { cachedDiscover, cachedTrending } from "@/lib/tmdb-cache";
import { pickRecommendation } from "@/lib/recommendation";
import { todayISO } from "@/lib/format";
import type { MovieResult } from "@/lib/movie-types";

/** Filme do dia do espaço: gêneros preferidos, senão tendências da semana. */
export async function getRecommendation(spaceId: string): Promise<MovieResult | null> {
  const [exclude, genres] = await Promise.all([spaceMovieIds(), favoriteGenreIds()]);
  const seed = `${spaceId}|${todayISO()}`;
  if (genres.length) {
    const found = await cachedDiscover(genres);
    const pick = found.ok ? pickRecommendation(found.value, exclude, seed) : null;
    if (pick) return pick;
  }
  const trending = await cachedTrending();
  return trending.ok ? pickRecommendation(trending.value, exclude, seed) : null;
}
