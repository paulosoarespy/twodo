import Image from "next/image";
import { remoteImageProps } from "@/lib/tmdb-image";
import Link from "next/link";
import { PairMark } from "@/components/brand/pair-mark";
import { PlacePlaceholder } from "@/components/restaurants/place-placeholder";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { cn } from "@/lib/utils";
import { CategoryChip, type CategoryKind } from "./category-chip";

type Character = { shape: AvatarShape; color: string };

/** Card de lugar: foto 4:3, título, sublegenda, categoria e quem está junto. */
export function PlaceCard({
  href,
  title,
  meta,
  imageUrl,
  kind,
  authors,
  className,
}: {
  href: string;
  title: string;
  meta?: string | null;
  imageUrl: string | null;
  kind: CategoryKind;
  authors?: { a: Character; b?: Character };
  className?: string;
}) {
  return (
    <Link href={href} className={cn("flex w-[236px] flex-col gap-2 rounded-card bg-card p-2 pb-3 shadow-soft", className)}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[18px]">
        {imageUrl ? (
          <Image src={imageUrl} {...remoteImageProps(imageUrl, 236)} alt="" fill sizes="236px" className="object-cover" />
        ) : (
          <PlacePlaceholder className="size-full rounded-none" />
        )}
      </div>
      <div className="flex flex-col px-1">
        <p className="text-card-title line-clamp-2">{title}</p>
        {meta && <p className="text-legenda line-clamp-1 text-muted-foreground">{meta}</p>}
      </div>
      <div className="flex items-center justify-between px-1">
        <CategoryChip kind={kind} />
        {authors && <PairMark a={authors.a} b={authors.b} size={36} />}
      </div>
    </Link>
  );
}
