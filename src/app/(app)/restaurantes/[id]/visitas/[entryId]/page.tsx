import { Suspense } from "react";
import { EntryScreen } from "@/components/entries/entry-screen";
import { DetailSkeleton } from "@/components/page-skeletons";

async function RestaurantEntry({ params }: PageProps<"/restaurantes/[id]/visitas/[entryId]">) {
  const { id, entryId } = await params;
  return <EntryScreen kind="restaurant" itemId={id} entryId={entryId} />;
}

export default function RestaurantEntryPage(props: PageProps<"/restaurantes/[id]/visitas/[entryId]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <RestaurantEntry {...props} />
    </Suspense>
  );
}
