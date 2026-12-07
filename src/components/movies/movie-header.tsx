import { FavoriteButton } from "@/components/restaurants/favorite-button";
import { MovieActions, RewatchButton } from "@/components/movies/movie-actions";
import { MoviePoster } from "@/components/movies/movie-poster";
import { movieMeta, type MovieDetail } from "@/lib/movies";

function duration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${m}min` : ""}` : `${m}min`;
}

export function MovieHeader({ item }: { item: MovieDetail }) {
  const meta = movieMeta(item);
  const info = [meta.year, meta.genres.join(", "), meta.runtime ? duration(meta.runtime) : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <header className="flex gap-4">
      <MoviePoster src={item.image_url} className="w-28" sizes="112px" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-1">
          <h1 className="flex-1 font-serif text-3xl italic">{item.title}</h1>
          <MovieActions itemId={item.id} status={item.status} />
        </div>
        {info && <p className="text-sm text-muted-foreground">{info}</p>}
        <div className="flex">
          <FavoriteButton itemId={item.id} favorite={item.favorite} />
          <RewatchButton itemId={item.id} rewatch={item.rewatch} />
        </div>
      </div>
    </header>
  );
}
