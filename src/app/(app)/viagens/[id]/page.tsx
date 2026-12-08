import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryChip } from "@/components/kit/category-chip";
import { DetailHero, GlassSlot } from "@/components/kit/detail-hero";
import { ListGroup, ListRow } from "@/components/kit/list-group";
import { DetailSkeleton } from "@/components/page-skeletons";
import { AddToTrip } from "@/components/trips/add-to-trip";
import { SavingsCard } from "@/components/trips/savings-card";
import { TripActions } from "@/components/trips/trip-actions";
import { TripArt } from "@/components/trips/trip-card";
import { TripItems } from "@/components/trips/trip-items";
import { TripSuggestions } from "@/components/trips/trip-suggestions";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/format";
import { guard } from "@/lib/redirect-if-needed";
import { formatBRL, formatTripRange, TRIP_PHASE_LABEL, tripDayOf, tripDays } from "@/lib/trip-rules";
import { getTripDetail, linkableItems } from "@/lib/trips";

async function Trip({ params }: PageProps<"/viagens/[id]">) {
  const { id } = await params;
  const today = todayISO();
  const [, trip, linkable] = await Promise.all([guard(`/viagens/${id}`), getTripDetail(id, today), linkableItems(id)]);
  if (!trip) notFound();
  const range = formatTripRange(trip.start_date, trip.end_date);
  const days = tripDays(trip.start_date, trip.end_date);
  const meta = [
    range,
    days ? (days === 1 ? "1 dia" : `${days} dias`) : null,
    trip.phase === "ongoing" && trip.start_date ? `hoje é o dia ${tripDayOf(trip.start_date, today)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const options = (linked: { id: string; title: string }[], free: { id: string; title: string }[]) =>
    [...free.map((i) => ({ id: i.id, title: i.title, linked: false })), ...linked.map((i) => ({ id: i.id, title: i.title, linked: true }))];
  const hasLodging = Boolean(trip.lodging_name) || trip.lodging_cost_cents != null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-9 pb-4">
      <DetailHero
        imageUrl={null}
        fallback={<TripArt iconClass="size-40" />}
        backHref="/viagens"
        title={trip.destination}
        meta={meta || null}
        chips={
          <>
            <CategoryChip kind="trip" />
            <span className="inline-flex h-6 items-center rounded-full bg-primary-soft px-2 text-legenda text-primary-strong">
              {TRIP_PHASE_LABEL[trip.phase]}
            </span>
          </>
        }
        actions={
          <>
            <AddToTrip
              tripId={trip.id}
              destination={trip.destination}
              restaurants={options(trip.restaurants, linkable.restaurants)}
              experiences={options(trip.experiences, linkable.experiences)}
            />
            <Link href={`/viagens/${trip.id}/editar`} className={buttonVariants({ variant: "glass" })}>
              Editar
            </Link>
          </>
        }
        menu={
          <GlassSlot>
            <TripActions tripId={trip.id} />
          </GlassSlot>
        }
      />
      <div className="px-5">
        <SavingsCard
          tripId={trip.id}
          today={today}
          viewerId={trip.viewerId}
          summary={trip.savings}
          contributions={trip.contributions}
        />
      </div>
      {hasLodging && (
        <ListGroup>
          <ListRow
            title="Hospedagem"
            value={
              <>
                {trip.lodging_name &&
                  (trip.lodging_url ? (
                    <a href={trip.lodging_url} target="_blank" rel="noopener noreferrer" className="text-primary-strong underline-offset-2 hover:underline">
                      {trip.lodging_name}
                    </a>
                  ) : (
                    trip.lodging_name
                  ))}
                {trip.lodging_name && trip.lodging_cost_cents != null && " · "}
                {trip.lodging_cost_cents != null && formatBRL(trip.lodging_cost_cents)}
              </>
            }
          />
        </ListGroup>
      )}
      <TripItems tripId={trip.id} restaurants={trip.restaurants} experiences={trip.experiences} />
      <Suspense fallback={<Skeleton className="mx-5 h-40 rounded-card" aria-label="Carregando sugestões" />}>
        <div className="px-5 empty:hidden">
          <TripSuggestions trip={trip} />
        </div>
      </Suspense>
      {trip.notes && (
        <section className="mx-5 flex flex-col gap-2">
          <h2 className="text-legenda px-4 text-muted-foreground uppercase">Notas</h2>
          <p className="text-body rounded-card bg-card p-4 whitespace-pre-line shadow-soft">{trip.notes}</p>
        </section>
      )}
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
