import Link from "next/link";
import { formatTripRange, TRIP_PHASE_LABEL, tripDays, type TripPhase } from "@/lib/trip-rules";

export type TripCardData = {
  id: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  phase: TripPhase;
  item_count: number;
};

export function TripCard({ trip }: { trip: TripCardData }) {
  const range = formatTripRange(trip.start_date, trip.end_date);
  const days = tripDays(trip.start_date, trip.end_date);
  return (
    <li>
      <Link href={`/viagens/${trip.id}`} className="flex flex-col gap-1 rounded-xl bg-card p-4">
        <div className="flex items-start gap-2">
          <p className="flex-1 font-medium">{trip.destination}</p>
          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-strong">
            {TRIP_PHASE_LABEL[trip.phase]}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{range ? `${range} · ${days === 1 ? "1 dia" : `${days} dias`}` : "Sem data"}</span>
          <span>{trip.item_count === 1 ? "1 item" : `${trip.item_count} itens`}</span>
        </div>
      </Link>
    </li>
  );
}
