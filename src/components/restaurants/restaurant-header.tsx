import { FavoriteButton } from "@/components/restaurants/favorite-button";
import { RestaurantActions } from "@/components/restaurants/restaurant-actions";
import { PlacePlaceholder } from "@/components/restaurants/place-placeholder";
import { GoogleRatingField } from "@/components/restaurants/google-rating-field";
import { meta, type RestaurantDetail } from "@/lib/items";

export function RestaurantHeader({ item }: { item: RestaurantDetail }) {
  const m = meta(item);
  return (
    <header className="flex flex-col gap-3">
      {item.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image_url} alt="" className="h-48 w-full rounded-lg object-cover" />
      ) : (
        <PlacePlaceholder className="h-32 w-full rounded-lg" />
      )}
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{item.title}</h1>
          {m.category && <p className="text-sm text-muted-foreground">{m.category}</p>}
          {m.address &&
            (m.maps_url ? (
              <a href={m.maps_url} target="_blank" rel="noreferrer" className="text-sm underline">
                {m.address}
              </a>
            ) : (
              <p className="text-sm">{m.address}</p>
            ))}
          <div className="text-sm text-muted-foreground">
            <GoogleRatingField itemId={item.id} rating={m.google_rating ?? null} />
          </div>
          <p className="text-sm text-muted-foreground">
            {item.visit_count === 1 ? "1 visita" : `${item.visit_count} visitas`}
            {" · "}
            {item.status === "want" ? "Quero ir" : "Já fomos"}
          </p>
        </div>
        <FavoriteButton itemId={item.id} favorite={item.favorite} />
        <RestaurantActions itemId={item.id} status={item.status} />
      </div>
    </header>
  );
}
