import Link from "next/link";
import { Suspense } from "react";
import { ManualForm } from "@/components/restaurants/manual-form";
import { PlaceSearch } from "@/components/restaurants/place-search";
import { placesAttribution } from "@/lib/places";
import { guard } from "@/lib/redirect-if-needed";

async function NewRestaurant({ searchParams }: PageProps<"/restaurantes/novo">) {
  await guard("/restaurantes/novo");
  const { manual } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/restaurantes" className="text-sm text-muted-foreground">
        ← Restaurantes
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">
        {manual ? "Cadastrar manualmente" : "Adicionar restaurante"}
      </h1>
      {manual ? <ManualForm /> : <PlaceSearch attribution={placesAttribution()} />}
    </main>
  );
}

export default function NewRestaurantPage(props: PageProps<"/restaurantes/novo">) {
  return (
    <Suspense>
      <NewRestaurant {...props} />
    </Suspense>
  );
}
