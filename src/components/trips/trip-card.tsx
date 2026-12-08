import Link from "next/link";
import { ChevronRight, Plane } from "lucide-react";
import { daysUntil, formatTripRange, tripDayOf, tripDays, type TripPhase } from "@/lib/trip-rules";

export type TripCardData = {
  id: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  phase: TripPhase;
  item_count: number;
};

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const places = (n: number) => (n === 1 ? "1 lugar" : `${n} lugares`);

/** "Acontecendo · dia 3 de 8", "Planejada · faltam 85 dias". */
export function tripStatus(trip: TripCardData, today: string): string | null {
  if (!trip.start_date) return null;
  if (trip.phase === "ongoing") return `Acontecendo · dia ${tripDayOf(trip.start_date, today)} de ${tripDays(trip.start_date, trip.end_date)}`;
  if (trip.phase === "planned") {
    const n = daysUntil(trip.start_date, today);
    return `Planejada · ${n === 1 ? "falta 1 dia" : `faltam ${n} dias`}`;
  }
  return null;
}

/** Fundo da viagem sem foto (o banco não guarda foto de viagem). */
export function TripArt({ iconClass = "size-28" }: { iconClass?: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-viagens-suave text-cat-viagens">
      <Plane className={iconClass} />
    </div>
  );
}

export function TripCard({ trip, size, today }: { trip: TripCardData; size: "large" | "compact"; today: string }) {
  const range = formatTripRange(trip.start_date, trip.end_date);
  const days = tripDays(trip.start_date, trip.end_date);

  if (size === "large") {
    const status = tripStatus(trip, today);
    return (
      <Link href={`/viagens/${trip.id}`} className="relative mx-5 flex h-[220px] flex-col justify-between overflow-hidden rounded-card p-4 shadow-soft">
        <TripArt />
        {status && <span className="relative self-start rounded-full bg-card/90 px-3 py-1 text-legenda">{status}</span>}
        <div className="relative">
          <p className="text-title-2 line-clamp-2">{trip.destination}</p>
          {range && <p className="text-meta text-muted-foreground">{`${range} · ${days === 1 ? "1 dia" : `${days} dias`}`}</p>}
        </div>
      </Link>
    );
  }

  const sub = trip.start_date
    ? `${MONTHS[Number(trip.start_date.slice(5, 7)) - 1]} ${trip.start_date.slice(0, 4)} · ${places(trip.item_count)}`
    : `${places(trip.item_count)} ${trip.item_count === 1 ? "salvo" : "salvos"}`;
  return (
    <Link href={`/viagens/${trip.id}`} className="mx-5 flex items-center gap-3 rounded-card bg-card p-3 shadow-soft">
      <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl">
        <TripArt iconClass="size-7" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-card-title truncate">{trip.destination}</span>
        <span className="text-legenda text-muted-foreground">{sub}</span>
      </span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
