import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmptyState } from "@/components/kit/empty-state";
import { ListScreen } from "@/components/kit/list-screen";
import { SectionTitle } from "@/components/kit/section-title";
import { ListSkeleton } from "@/components/page-skeletons";
import { TripCard } from "@/components/trips/trip-card";
import { buttonVariants } from "@/components/ui/button";
import { toShape } from "@/lib/avatar-shapes";
import { todayISO } from "@/lib/format";
import { guard } from "@/lib/redirect-if-needed";
import { TRIP_PHASE_LABEL, type TripPhase } from "@/lib/trip-rules";
import { listTrips } from "@/lib/trips";

const GROUPS: { phase: TripPhase; size: "large" | "compact" }[] = [
  { phase: "ongoing", size: "large" },
  { phase: "planned", size: "large" },
  { phase: "undated", size: "compact" },
  { phase: "past", size: "compact" },
];

async function Trips() {
  // A fase depende do dia de hoje: a lista é sempre dinâmica.
  await connection();
  const today = todayISO();
  // Sessão e dados em paralelo: o RLS já limita os dados; o guard só decide o redirecionamento.
  const [{ profile }, trips] = await Promise.all([guard("/viagens"), listTrips(today)]);

  return (
    <ListScreen title="Viagens" addHref="/viagens/nova" addLabel="Nova viagem">
      {trips.length === 0 ? (
        <EmptyState
          shape={toShape(profile?.shape)}
          title="Nenhuma viagem ainda"
          text="Para onde vocês querem ir?"
          action={
            <Link href="/viagens/nova" className={buttonVariants()}>
              Nova viagem
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-9 pt-2">
          {GROUPS.map(({ phase, size }) => {
            const group = trips.filter((t) => t.phase === phase);
            if (!group.length) return null;
            return (
              <section key={phase} className="flex flex-col gap-3">
                <SectionTitle title={TRIP_PHASE_LABEL[phase]} />
                <ul className="flex flex-col gap-3">
                  {group.map((t) => (
                    <li key={t.id}>
                      <TripCard trip={t} size={size} today={today} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </ListScreen>
  );
}

export default function TripsPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Trips />
    </Suspense>
  );
}
