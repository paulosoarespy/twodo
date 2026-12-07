import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HomeSkeleton } from "@/components/page-skeletons";
import { TripForm } from "@/components/trips/trip-form";
import { todayISO } from "@/lib/format";
import { guard } from "@/lib/redirect-if-needed";
import { getTripDetail } from "@/lib/trips";

async function EditTrip({ params }: PageProps<"/viagens/[id]/editar">) {
  const { id } = await params;
  const [, trip] = await Promise.all([guard(`/viagens/${id}/editar`), getTripDetail(id, todayISO())]);
  if (!trip) notFound();
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href={`/viagens/${id}`} className="text-sm text-muted-foreground">
        ← {trip.destination}
      </Link>
      <h1 className="font-serif text-4xl italic">Editar viagem</h1>
      <TripForm trip={trip} />
    </main>
  );
}

export default function EditTripPage(props: PageProps<"/viagens/[id]/editar">) {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <EditTrip {...props} />
    </Suspense>
  );
}
