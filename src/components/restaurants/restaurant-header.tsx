import { MapPin, UtensilsCrossed } from "lucide-react";
import { CategoryChip } from "@/components/kit/category-chip";
import { DetailHero, GlassSlot } from "@/components/kit/detail-hero";
import { FavoriteButton } from "@/components/restaurants/favorite-button";
import { RestaurantActions } from "@/components/restaurants/restaurant-actions";
import { GoogleRatingField } from "@/components/restaurants/google-rating-field";
import { meta, type RestaurantDetail } from "@/lib/items";

export function RestaurantHeader({ item }: { item: RestaurantDetail }) {
  const m = meta(item);
  return (
    <DetailHero
      imageUrl={item.image_url}
      fallback={
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-restaurantes-suave text-cat-restaurantes">
          <UtensilsCrossed className="size-24" />
        </div>
      }
      backHref={`/restaurantes?lista=${item.status}`}
      title={item.title}
      meta={
        <div className="flex flex-col gap-1">
          <span>
            {[m.category, item.visit_count === 1 ? "1 visita" : `${item.visit_count} visitas`].filter(Boolean).join(" · ")}
          </span>
          {m.address &&
            (m.maps_url ? (
              <a href={m.maps_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                <MapPin className="size-4" aria-hidden="true" />
                {m.address}
              </a>
            ) : (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" />
                {m.address}
              </span>
            ))}
          <GoogleRatingField itemId={item.id} rating={m.google_rating ?? null} />
        </div>
      }
      chips={
        <>
          <CategoryChip kind="restaurant" />
          <span className="inline-flex h-6 items-center rounded-full bg-primary-soft px-2 text-legenda text-primary-strong">
            {item.status === "want" ? "Quero ir" : "Já fomos"}
          </span>
        </>
      }
      actions={null}
      menu={
        <>
          <GlassSlot>
            <FavoriteButton itemId={item.id} favorite={item.favorite} />
          </GlassSlot>
          <GlassSlot>
            <RestaurantActions itemId={item.id} status={item.status} />
          </GlassSlot>
        </>
      }
    />
  );
}
