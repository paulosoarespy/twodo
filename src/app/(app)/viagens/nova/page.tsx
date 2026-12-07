import Link from "next/link";
import { Suspense } from "react";
import { HomeSkeleton } from "@/components/page-skeletons";
import { TripForm } from "@/components/trips/trip-form";
import { guard } from "@/lib/redirect-if-needed";

async function NewTrip() {
  await guard("/viagens/nova");
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/viagens" className="text-sm text-muted-foreground">
        ← Viagens
      </Link>
      <h1 className="font-serif text-4xl italic">Nova viagem</h1>
      <TripForm />
    </main>
  );
}

export default function NewTripPage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <NewTrip />
    </Suspense>
  );
}
