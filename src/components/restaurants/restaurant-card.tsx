import Link from "next/link";
import { FavoriteButton } from "@/components/restaurants/favorite-button";
import { PlacePlaceholder } from "@/components/restaurants/place-placeholder";
import { formatRating } from "@/lib/format";
import { meta, type RestaurantListItem } from "@/lib/items";

export function RestaurantCard({ item }: { item: RestaurantListItem }) {
  const m = meta(item);
  return (
    <li className="flex items-center gap-3 rounded-xl bg-card p-4">
      <Link href={`/restaurantes/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className="size-16 shrink-0 rounded-md object-cover" />
        ) : (
          <PlacePlaceholder className="size-16" />
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate font-medium">{item.title}</p>
          {m.category && <p className="truncate text-xs text-muted-foreground">{m.category}</p>}
          <p className="text-xs text-muted-foreground">
            {m.google_rating != null && <>Google {formatRating(m.google_rating)} · </>}
            {item.visit_count === 1 ? "1 visita" : `${item.visit_count} visitas`}
          </p>
        </div>
      </Link>
      <FavoriteButton itemId={item.id} favorite={item.favorite} />
    </li>
  );
}
