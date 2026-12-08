import { SheetPage } from "@/components/kit/sheet-page";
import { Suspense } from "react";
import { HomeSkeleton } from "@/components/page-skeletons";
import { TripForm } from "@/components/trips/trip-form";
import { guard } from "@/lib/redirect-if-needed";

async function NewTrip() {
  await guard("/viagens/nova");
  return (
    <SheetPage title="Nova viagem" closeHref={"/viagens"}>
      <TripForm />
    </SheetPage>
  );
}

export default function NewTripPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <NewTrip />
    </Suspense>
  );
}
