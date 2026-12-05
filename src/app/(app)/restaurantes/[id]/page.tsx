import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddEntry } from "@/components/entries/add-entry";
import { DeleteEntryButton } from "@/components/entries/delete-entry-button";
import { EntryList } from "@/components/entries/entry-list";
import { todayISO } from "@/lib/format";
import { RestaurantHeader } from "@/components/restaurants/restaurant-header";
import { getRestaurant } from "@/lib/items";
import { guard } from "@/lib/redirect-if-needed";

async function Restaurant({ params }: PageProps<"/restaurantes/[id]">) {
  const { id } = await params;
  const { userId } = await guard(`/restaurantes/${id}`);
  const item = await getRestaurant(id);
  if (!item) notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 p-4">
      <Link href={`/restaurantes?aba=${item.status === "want" ? "quero" : "fomos"}`} className="text-sm text-muted-foreground">
        ← Restaurantes
      </Link>
      <RestaurantHeader item={item} />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Visitas</h2>
        <AddEntry itemId={item.id} today={todayISO()} />
        <EntryList
          entries={item.entries}
          action={(e) => (e.author.id === userId ? <DeleteEntryButton entryId={e.id} /> : null)}
        />
      </section>
    </main>
  );
}

export default function RestaurantPage(props: PageProps<"/restaurantes/[id]">) {
  return (
    <Suspense>
      <Restaurant {...props} />
    </Suspense>
  );
}
