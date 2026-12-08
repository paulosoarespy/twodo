import { Film } from "lucide-react";
import { CategoryChip } from "@/components/kit/category-chip";
import { DetailHero, GlassSlot } from "@/components/kit/detail-hero";
import { FavoriteButton } from "@/components/restaurants/favorite-button";
import { MovieActions, RewatchButton } from "@/components/movies/movie-actions";
import { formatRating } from "@/lib/format";
import { movieMeta, type MovieDetail } from "@/lib/movies";

function duration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${m}min` : ""}` : `${m}min`;
}

export function MovieHeader({ item }: { item: MovieDetail }) {
  const meta = movieMeta(item);
  const info = [
    meta.genres.join(", ") || null,
    meta.year,
    meta.runtime ? duration(meta.runtime) : null,
    meta.tmdb_rating != null ? `TMDB ${formatRating(meta.tmdb_rating)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <DetailHero
      imageUrl={item.image_url}
      fallback={
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-filmes-suave text-cat-filmes">
          <Film className="size-24" />
        </div>
      }
      backHref={`/filmes?lista=${item.status}`}
      title={item.title}
      meta={info || null}
      chips={
        <>
          <CategoryChip kind="movie" />
          <span className="inline-flex h-6 items-center rounded-full bg-primary-soft px-2 text-legenda text-primary-strong">
            {item.status === "want" ? "Quero ver" : "Já vimos"}
          </span>
        </>
      }
      actions={<RewatchButton itemId={item.id} rewatch={item.rewatch} />}
      menu={
        <>
          <GlassSlot>
            <FavoriteButton itemId={item.id} favorite={item.favorite} />
          </GlassSlot>
          <GlassSlot>
            <MovieActions itemId={item.id} status={item.status} />
          </GlassSlot>
        </>
      }
    />
  );
}
