import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { TripCard } from "@/components/trips/trip-card";
import { todayISO } from "@/lib/format";
import { guard } from "@/lib/redirect-if-needed";
import { TRIP_PHASE_LABEL, type TripPhase } from "@/lib/trip-rules";
import { listTrips } from "@/lib/trips";

const GROUPS: TripPhase[] = ["ongoing", "planned", "undated", "past"];

async function Trips() {
  // A fase depende do dia de hoje: a lista é sempre dinâmica.
  await connection();
  // Sessão e dados em paralelo: o RLS já limita os dados; o guard só decide o redirecionamento.
  const [, trips] = await Promise.all([guard("/viagens"), listTrips(todayISO())]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-4xl italic">Viagens</h1>
        <Link href="/viagens/nova" className={buttonVariants({ size: "sm" })}>
          Nova viagem
        </Link>
      </header>

      {trips.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-muted-foreground">
          <p>Nenhuma viagem ainda.</p>
          <Link href="/viagens/nova" className={buttonVariants()}>
            Nova viagem
          </Link>
        </div>
      ) : (
        GROUPS.map((phase) => {
          const group = trips.filter((t) => t.phase === phase);
          if (!group.length) return null;
          return (
            <section key={phase} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-muted-foreground">{TRIP_PHASE_LABEL[phase]}</h2>
              <ul className="flex flex-col gap-3">
                {group.map((t) => (
                  <TripCard key={t.id} trip={t} />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </main>
  );
}

export default function TripsPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Trips />
    </Suspense>
  );
}
