"use client";

import { useState, useTransition } from "react";
import { addSuggestedRestaurant, chooseLodging } from "@/actions/trips";
import { Button } from "@/components/ui/button";
import type { NearbyCategory, PlaceResult } from "@/lib/places/types";

const LABELS: Record<NearbyCategory, { idle: string; done: string }> = {
  restaurant: { idle: "Adicionar à viagem", done: "Na viagem" },
  hotel: { idle: "Escolher hospedagem", done: "Escolhida" },
};

export function SuggestionCard({
  tripId,
  kind,
  place,
  done,
}: {
  tripId: string;
  kind: NearbyCategory;
  place: PlaceResult;
  done: boolean;
}) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isDone = done || added;
  const details = [place.metadata.category, place.metadata.address].filter(Boolean).join(" · ");

  function act() {
    setError(null);
    start(async () => {
      const res = kind === "restaurant" ? await addSuggestedRestaurant(tripId, place) : await chooseLodging(tripId, place);
      if (res.error) setError(res.error);
      else setAdded(true);
    });
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl bg-card p-3">
      <div className="flex flex-col gap-0.5">
        <span className="font-medium">{place.title}</span>
        {details && <span className="text-xs text-muted-foreground">{details}</span>}
      </div>
      <div className="flex items-center gap-3">
        <Button size="sm" variant={isDone ? "secondary" : "default"} disabled={isDone || pending} onClick={act}>
          {isDone ? LABELS[kind].done : LABELS[kind].idle}
        </Button>
        {place.metadata.maps_url && (
          <a
            href={place.metadata.maps_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-primary-strong underline-offset-2 hover:underline"
          >
            Ver no mapa
          </a>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </li>
  );
}
