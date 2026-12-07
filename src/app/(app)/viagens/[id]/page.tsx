import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/page-skeletons";
import { TripActions } from "@/components/trips/trip-actions";
import { TripItems } from "@/components/trips/trip-items";
import { TripSuggestions } from "@/components/trips/trip-suggestions";
import { SavingsCard } from "@/components/trips/savings-card";
import { Skeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/format";
import { guard } from "@/lib/redirect-if-needed";
import { formatBRL, formatTripRange, TRIP_PHASE_LABEL, tripDays } from "@/lib/trip-rules";
import { getTripDetail, linkableItems } from "@/lib/trips";

async function Trip({ params }: PageProps<"/viagens/[id]">) {
  const { id } = await params;
  const [, trip, linkable] = await Promise.all([
    guard(`/viagens/${id}`),
    getTripDetail(id, todayISO()),
    linkableItems(id),
  ]);
  if (!trip) notFound();
  const range = formatTripRange(trip.start_date, trip.end_date);
  const days = tripDays(trip.start_date, trip.end_date);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 p-4">
      <Link href="/viagens" className="text-sm text-muted-foreground">
        ← Viagens
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex items-start gap-1">
          <h1 className="flex-1 font-serif text-3xl italic">{trip.destination}</h1>
          <TripActions tripId={trip.id} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-strong">
            {TRIP_PHASE_LABEL[trip.phase]}
          </span>
          {range && <span>{`${range} · ${days === 1 ? "1 dia" : `${days} dias`}`}</span>}
        </div>
        {(trip.lodging_name || trip.lodging_cost_cents != null) && (
          <p className="text-sm">
            Hospedagem:{" "}
            {trip.lodging_name &&
              (trip.lodging_url ? (
                <a
                  href={trip.lodging_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-strong underline-offset-2 hover:underline"
                >
                  {trip.lodging_name}
                </a>
              ) : (
                trip.lodging_name
              ))}
            {trip.lodging_name && trip.lodging_cost_cents != null && " · "}
            {trip.lodging_cost_cents != null && formatBRL(trip.lodging_cost_cents)}
          </p>
        )}
      </header>
      {trip.notes && <p className="whitespace-pre-line text-sm text-neutro-800">{trip.notes}</p>}
      <SavingsCard
        tripId={trip.id}
        today={todayISO()}
        viewerId={trip.viewerId}
        summary={trip.savings}
        contributions={trip.contributions}
      />
      <TripItems
        tripId={trip.id}
        restaurants={trip.restaurants}
        experiences={trip.experiences}
        linkable={linkable}
      />
      <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" aria-label="Carregando sugestões" />}>
        <TripSuggestions trip={trip} />
      </Suspense>
    </main>
  );
}

export default function TripPage(props: PageProps<"/viagens/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Trip {...props} />
    </Suspense>
  );
}
