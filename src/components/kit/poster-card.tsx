import Image from "next/image";
import { remoteImageProps } from "@/lib/tmdb-image";
import Link from "next/link";
import { Film, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

/** Cartaz 140×210 com véu e texto branco; `rank` vira o número grande do canto. */
export function PosterCard({
  href,
  title,
  meta,
  imageUrl,
  rank,
  favorite,
  className,
}: {
  href: string;
  title: string;
  meta?: string | null;
  imageUrl: string | null;
  rank?: number;
  favorite?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("relative flex h-[210px] w-[140px] flex-col justify-end overflow-hidden rounded-card bg-sunken shadow-soft", className)}
    >
      {imageUrl ? (
        <Image src={imageUrl} {...remoteImageProps(imageUrl, 140)} alt="" fill sizes="140px" className="object-cover" />
      ) : (
        <div data-testid="poster-placeholder" aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-filmes-suave text-cat-filmes">
          <Film className="size-10" />
        </div>
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      {rank != null && (
        <span aria-hidden="true" className="absolute top-2 left-3 text-[56px] leading-none font-bold text-white drop-shadow">
          {rank}
        </span>
      )}
      {favorite && (
        <span className="glass absolute top-2 right-2 flex size-7 items-center justify-center rounded-full">
          <Heart className="size-4 fill-current text-white" aria-label="Favorito" />
        </span>
      )}
      <div className="relative p-3 text-white">
        <p className="text-card-title line-clamp-2">{title}</p>
        {meta && <p className="text-legenda line-clamp-1 text-white/80">{meta}</p>}
      </div>
    </Link>
  );
}
