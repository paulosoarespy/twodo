import { SuggestionsPanel } from "@/components/trips/suggestions-panel";
import { placesAttribution } from "@/lib/places";
import { cachedSearchNearby } from "@/lib/places-cache";
import type { TripDetail } from "@/lib/trips";

/** Sugestões de restaurantes e hotéis perto do destino. Sem chave ou com o provedor fora: não renderiza. */
export async function TripSuggestions({ trip }: { trip: TripDetail }) {
  const source = process.env.PLACES_PROVIDER?.trim() || "geoapify";
  const [restaurants, hotels] = await Promise.all([
    cachedSearchNearby(trip.destination, "restaurant", source),
    cachedSearchNearby(trip.destination, "hotel", source),
  ]);
  if (!restaurants.ok && !hotels.ok) return null;

  return (
    <SuggestionsPanel
      tripId={trip.id}
      restaurants={restaurants.ok ? restaurants.results : []}
      hotels={hotels.ok ? hotels.results : []}
      linkedIds={trip.restaurants.flatMap((r) => (r.external_id ? [r.external_id] : []))}
      lodgingName={trip.lodging_name}
      attribution={placesAttribution()}
    />
  );
}
