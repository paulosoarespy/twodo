"use client";

import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import { useState, useTransition } from "react";
import { unlinkItem } from "@/actions/trips";
import { ListGroup } from "@/components/kit/list-group";
import { PlaceCard } from "@/components/kit/place-card";
import { Shelf } from "@/components/kit/shelf";

type TripItem = { id: string; title: string; image_url?: string | null; metadata?: unknown };

function useUnlink(tripId: string, id: string) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return { pending, error, unlink: () => start(async () => setError((await unlinkItem(tripId, id)).error ?? null)) };
}

function RemoveButton({ title, pending, onClick, className }: { title: string; pending: boolean; onClick: () => void; className?: string }) {
  return (
    <button type="button" aria-label={`Tirar ${title} da viagem`} disabled={pending} onClick={onClick} className={className}>
      <X className="size-4" aria-hidden="true" />
    </button>
  );
}

function RestaurantTile({ tripId, item }: { tripId: string; item: TripItem }) {
  const { pending, error, unlink } = useUnlink(tripId, item.id);
  const meta = (item.metadata ?? {}) as { category?: string | null };
  return (
    <div className="relative">
      <PlaceCard href={`/restaurantes/${item.id}`} title={item.title} meta={meta.category ?? null} imageUrl={item.image_url ?? null} kind="restaurant" />
      <RemoveButton
        title={item.title}
        pending={pending}
        onClick={unlink}
        className="glass absolute top-4 right-4 flex size-8 items-center justify-center rounded-full"
      />
      {error && (
        <p role="alert" className="text-legenda w-[236px] pt-1 text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function ExperienceRow({ tripId, item }: { tripId: string; item: TripItem }) {
  const { pending, error, unlink } = useUnlink(tripId, item.id);
  return (
    <li>
      <div data-slot="list-row" className="ml-4 flex min-h-[52px] flex-wrap items-center gap-3 pr-2">
        <Link href={`/experiencias/${item.id}`} className="text-body flex flex-1 items-center gap-1 truncate">
          <span className="truncate">{item.title}</span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
        </Link>
        <RemoveButton title={item.title} pending={pending} onClick={unlink} className="p-2 text-muted-foreground" />
        {error && (
          <p role="alert" className="text-meta w-full pb-2 text-destructive">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}

/** Restaurantes em prateleira e experiências em lista agrupada, cada um com "tirar da viagem". */
export function TripItems({ tripId, restaurants, experiences }: { tripId: string; restaurants: TripItem[]; experiences: TripItem[] }) {
  if (restaurants.length === 0 && experiences.length === 0)
    return <p className="text-body px-5 text-center text-muted-foreground">Nada planejado ainda</p>;
  return (
    <>
      <Shelf title="Restaurantes na viagem">
        {restaurants.map((i) => (
          <RestaurantTile key={i.id} tripId={tripId} item={i} />
        ))}
      </Shelf>
      {experiences.length > 0 && (
        <ListGroup label="Experiências na viagem">
          {experiences.map((i) => (
            <ExperienceRow key={i.id} tripId={tripId} item={i} />
          ))}
        </ListGroup>
      )}
    </>
  );
}
