import { getSessionState } from "@/lib/profile";
import { getRecommendation } from "@/lib/recommendation-server";
import { MoviePoster } from "@/components/movies/movie-poster";
import { TmdbAttribution } from "@/components/movies/tmdb-attribution";
import { AddRecommendation } from "@/components/movies/add-recommendation";

/** Card "Filme para hoje" na home; some se não houver sugestão (sem chave, TMDB fora, tudo já na lista). */
export async function MovieRecommendation() {
  const { space } = await getSessionState();
  if (!space) return null;
  const movie = await getRecommendation(space.id);
  if (!movie) return null;
  const info = [movie.metadata.year, movie.metadata.genres.slice(0, 2).join(", ")].filter(Boolean).join(" · ");
  return (
    <section className="flex w-full max-w-md flex-col gap-2">
      <h2 className="font-serif text-2xl italic">Filme para hoje</h2>
      <div className="flex gap-4 rounded-xl bg-neutro-50 p-4">
        <MoviePoster src={movie.image_url} className="w-24" sizes="96px" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-semibold">{movie.title}</p>
          {info && <p className="text-xs text-muted-foreground">{info}</p>}
          {movie.metadata.overview && (
            <p className="line-clamp-3 text-sm text-neutro-800">{movie.metadata.overview}</p>
          )}
          <AddRecommendation tmdbId={Number(movie.external_id)} />
        </div>
      </div>
      <TmdbAttribution />
    </section>
  );
}
