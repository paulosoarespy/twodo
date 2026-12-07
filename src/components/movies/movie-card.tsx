import Link from "next/link";
import { Heart, Repeat } from "lucide-react";
import { MoviePoster } from "@/components/movies/movie-poster";
import { formatScore } from "@/lib/ratings";

export type MovieCardData = {
  id: string;
  title: string;
  image_url: string | null;
  favorite: boolean;
  rewatch: boolean;
  metadata: unknown;
  score: number | null;
};

export function MovieCard({ movie }: { movie: MovieCardData }) {
  const meta = (movie.metadata ?? {}) as { year?: number | null; tmdb_rating?: number | null };
  return (
    <li>
      <Link href={`/filmes/${movie.id}`} className="flex flex-col gap-1.5">
        <div className="relative">
          <MoviePoster src={movie.image_url} sizes="(max-width: 448px) 50vw, 200px" />
          <div className="absolute top-2 right-2 flex gap-1">
            {movie.favorite && <Heart aria-label="Favorito" className="size-5 fill-white text-white drop-shadow" />}
            {movie.rewatch && <Repeat aria-label="Rever" className="size-5 text-white drop-shadow" />}
          </div>
        </div>
        <p className="line-clamp-2 text-sm font-medium">{movie.title}</p>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{meta.year ?? ""}</span>
          {movie.score != null ? (
            <span className="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary-strong">
              {formatScore(movie.score)}
            </span>
          ) : meta.tmdb_rating != null ? (
            <span>TMDB {formatScore(meta.tmdb_rating)}</span>
          ) : null}
        </div>
      </Link>
    </li>
  );
}
