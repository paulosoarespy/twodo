import Image from "next/image";
import Link from "next/link";
import { Film, Heart } from "lucide-react";
import { remoteImageProps } from "@/lib/tmdb-image";

/** Linha da lista vertical: pôster 72×108, título em até 2 linhas, gênero · ano e nota. Vai dentro de `ListGroup`. */
export function PosterRow({
  href,
  title,
  meta,
  imageUrl,
  score,
  favorite,
}: {
  href: string;
  title: string;
  meta?: string | null;
  imageUrl: string | null;
  score?: string | null;
  favorite?: boolean;
}) {
  return (
    <li>
      <Link href={href} className="ml-4 flex items-center gap-3 py-3 pr-4">
        <span className="relative h-[108px] w-[72px] shrink-0 overflow-hidden rounded-lg bg-sunken">
          {imageUrl ? (
            <Image src={imageUrl} {...remoteImageProps(imageUrl, 72)} alt="" fill sizes="72px" className="object-cover" />
          ) : (
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-filmes-suave text-cat-filmes">
              <Film className="size-7" />
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-body-strong line-clamp-2">{title}</span>
          {meta && <span className="text-small truncate text-muted-foreground">{meta}</span>}
          {score && <span className="text-small font-semibold text-primary-strong">{score}</span>}
        </span>
        {favorite && <Heart className="size-5 shrink-0 fill-current text-primary-strong" aria-label="Favorito" />}
      </Link>
    </li>
  );
}
