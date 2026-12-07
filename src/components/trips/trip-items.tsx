"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useState, useTransition } from "react";
import { unlinkItem } from "@/actions/trips";
import { AddToTrip } from "@/components/trips/add-to-trip";

type TripItem = { id: string; title: string };

function ItemRow({ tripId, item, href }: { tripId: string; item: TripItem; href: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-xl bg-card p-3">
      <Link href={href} className="flex-1 truncate font-medium">
        {item.title}
      </Link>
      <button
        type="button"
        aria-label={`Tirar ${item.title} da viagem`}
        disabled={pending}
        className="p-1 text-muted-foreground hover:text-destructive"
        onClick={() => start(async () => setError((await unlinkItem(tripId, item.id)).error ?? null))}
      >
        <X className="size-4" />
      </button>
      {error && (
        <p role="alert" className="w-full text-xs text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}

export function TripItems({
  tripId,
  restaurants,
  experiences,
  linkable,
}: {
  tripId: string;
  restaurants: TripItem[];
  experiences: TripItem[];
  linkable: { restaurants: TripItem[]; experiences: TripItem[] };
}) {
  const empty = restaurants.length === 0 && experiences.length === 0;
  return (
    <div className="flex flex-col gap-4">
      {empty && <p className="py-2 text-center text-sm text-muted-foreground">Nada planejado ainda</p>}
      {restaurants.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Restaurantes</h2>
          <ul className="flex flex-col gap-2">
            {restaurants.map((i) => (
              <ItemRow key={i.id} tripId={tripId} item={i} href={`/restaurantes/${i.id}`} />
            ))}
          </ul>
        </section>
      )}
      {experiences.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Experiências</h2>
          <ul className="flex flex-col gap-2">
            {experiences.map((i) => (
              <ItemRow key={i.id} tripId={tripId} item={i} href={`/experiencias/${i.id}`} />
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap gap-2">
        <AddToTrip tripId={tripId} kind="restaurant" options={linkable.restaurants} />
        <AddToTrip tripId={tripId} kind="experience" options={linkable.experiences} />
      </div>
    </div>
  );
}
