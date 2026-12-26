import Link from "next/link";
import { Plane, Plus } from "lucide-react";
import { PairMark } from "@/components/brand/pair-mark";
import { GlassIconLink } from "@/components/kit/glass-icon-link";
import { UpdateBanner } from "@/components/update/update-banner";
import { buttonVariants } from "@/components/ui/button";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { daysUntil, formatTripRange, tripDays, tripDayOf } from "@/lib/trip-rules";
import type { TripListItem } from "@/lib/trips";
import { cn } from "@/lib/utils";

type Character = { shape: AvatarShape; color: string };

function when(trip: TripListItem, today: string): string | null {
  const range = formatTripRange(trip.start_date, trip.end_date);
  if (!range || !trip.start_date) return null;
  if (trip.phase === "ongoing") return `${range} · dia ${tripDayOf(trip.start_date, today)} de ${tripDays(trip.start_date, trip.end_date)}`;
  const n = daysUntil(trip.start_date, today);
  return `${range} · faltam ${n} ${n === 1 ? "dia" : "dias"}`;
}

/** Topo da Home: a próxima viagem (ou o convite para planejar uma) e a dupla, que leva ao perfil. */
export function HomeHero({ trip, pair, today }: { trip: TripListItem | null; pair: { a: Character; b?: Character }; today: string }) {
  return (
    <section className="relative flex h-[560px] flex-col justify-end overflow-hidden rounded-b-hero bg-cat-viagens-suave px-5 pb-6 pt-[calc(env(safe-area-inset-top)+16px)]">
      <Plane aria-hidden="true" className="absolute top-24 right-[-24px] size-64 -rotate-12 text-cat-viagens opacity-15" />
      <div className="absolute inset-x-5 top-[calc(env(safe-area-inset-top)+16px)] flex items-center justify-between">
        <p className="text-title-3">Para vocês</p>
        <Link href="/configuracoes" aria-label="Perfil e configurações" className="glass rounded-full px-2 py-1.5">
          <PairMark a={pair.a} b={pair.b} size={40} />
        </Link>
      </div>
      <UpdateBanner className="absolute inset-x-5 top-[calc(env(safe-area-inset-top)+84px)]" />
      <div className="relative flex flex-col gap-2">
        {trip ? (
          <>
            <p className="text-meta text-cat-viagens">{trip.phase === "ongoing" ? "Acontecendo agora" : "Próxima viagem"}</p>
            <h1 className="text-display line-clamp-2">{trip.destination}</h1>
            {when(trip, today) && <p className="text-body text-muted-foreground">{when(trip, today)}</p>}
            <div className="flex items-center gap-3 pt-3">
              <Link href={`/viagens/${trip.id}`} className={cn(buttonVariants({ variant: "glass" }), "flex-1")}>
                Ver viagem
              </Link>
              <GlassIconLink href="/viagens/nova" label="Nova viagem" icon={Plus} />
            </div>
          </>
        ) : (
          <>
            <h1 className="text-display">Que tal planejar a próxima viagem?</h1>
            <div className="pt-3">
              <Link href="/viagens/nova" className={cn(buttonVariants(), "w-full")}>
                Nova viagem
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
