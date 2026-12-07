"use client";

import { useState } from "react";
import { SuggestionCard } from "@/components/trips/suggestion-card";
import { cn } from "@/lib/utils";
import type { NearbyCategory, PlaceResult } from "@/lib/places/types";

const TABS: { key: NearbyCategory; label: string }[] = [
  { key: "restaurant", label: "Restaurantes" },
  { key: "hotel", label: "Hotéis" },
];

export function SuggestionsPanel({
  tripId,
  restaurants,
  hotels,
  linkedIds,
  lodgingUrl,
  attribution,
}: {
  tripId: string;
  restaurants: PlaceResult[];
  hotels: PlaceResult[];
  /** `external_id` dos restaurantes já ligados à viagem. */
  linkedIds: string[];
  /** Link da hospedagem escolhida (`trips.lodging_url`). */
  lodgingUrl: string | null;
  attribution: string | null;
}) {
  const [tab, setTab] = useState<NearbyCategory>(restaurants.length || !hotels.length ? "restaurant" : "hotel");
  const empty = restaurants.length === 0 && hotels.length === 0;
  const list = tab === "restaurant" ? restaurants : hotels;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Sugestões no destino</h2>
      {empty ? (
        <p className="text-sm text-muted-foreground">Não achamos sugestões para esse destino.</p>
      ) : (
        <>
          <div role="tablist" className="flex gap-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm",
                  tab === t.key ? "bg-primary-soft font-semibold text-primary-strong" : "text-muted-foreground",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          {list.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nada por aqui.</p>
          ) : (
            <ul role="tabpanel" className="flex flex-col gap-2">
              {list.map((p) => (
                <SuggestionCard
                  key={`${tab}:${p.external_id}`}
                  tripId={tripId}
                  kind={tab}
                  place={p}
                  done={tab === "restaurant" ? linkedIds.includes(p.external_id) : lodgingUrl != null && p.metadata.maps_url === lodgingUrl}
                />
              ))}
            </ul>
          )}
        </>
      )}
      {attribution && <p className="text-xs text-muted-foreground">{attribution}</p>}
    </section>
  );
}
