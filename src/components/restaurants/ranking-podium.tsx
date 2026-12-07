import Link from "next/link";
import type { RankedItem } from "@/lib/items";
import { PlacePlaceholder } from "@/components/restaurants/place-placeholder";
import { formatScore } from "@/lib/ratings";
import { cn } from "@/lib/utils";

const STEP: Record<number, string> = { 1: "h-20 bg-primary/30", 2: "h-14 bg-primary/15", 3: "h-10 bg-primary/15" };

/** Os 3 primeiros do ranking, na ordem visual 2º · 1º · 3º. */
export function RankingPodium({ items }: { items: RankedItem[] }) {
  if (items.length === 0) return null;
  const places = [
    { item: items[1], position: 2 },
    { item: items[0], position: 1 },
    { item: items[2], position: 3 },
  ].filter((p): p is { item: RankedItem; position: number } => Boolean(p.item));
  return (
    <ol className="grid grid-cols-3 items-end gap-2">
      {places.map(({ item, position }) => (
        <li
          key={item.id}
          data-testid="podium-place"
          data-position={position}
          className={cn(position === 1 && "col-start-2", position === 2 && "col-start-1", position === 3 && "col-start-3", "row-start-1")}
        >
          <Link href={`/restaurantes/${item.id}`} className="flex flex-col items-center gap-1 text-center">
            {item.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image_url} alt="" className="size-16 rounded-full object-cover" />
            ) : (
              <PlacePlaceholder className="size-16 rounded-full" />
            )}
            <span className="w-full truncate text-sm font-medium">{item.title}</span>
            <span className="text-lg font-semibold">{formatScore(item.score)}</span>
            <span
              className={cn(
                "flex w-full items-start justify-center rounded-t-md pt-1 text-sm font-semibold text-primary",
                STEP[position],
              )}
            >
              {position}º
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
