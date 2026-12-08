import { SheetPage } from "@/components/kit/sheet-page";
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
    <SheetPage title="Editar viagem" closeHref={`/viagens/${id}`}>
      <TripForm trip={trip} />
    </SheetPage>
  );
}

export default function EditTripPage(props: PageProps<"/viagens/[id]/editar">) {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <EditTrip {...props} />
    </Suspense>
  );
}
