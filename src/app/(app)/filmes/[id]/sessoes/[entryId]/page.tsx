import { Suspense } from "react";
import { EntryScreen } from "@/components/entries/entry-screen";
import { DetailSkeleton } from "@/components/page-skeletons";

async function MovieEntry({ params }: PageProps<"/filmes/[id]/sessoes/[entryId]">) {
  const { id, entryId } = await params;
  return <EntryScreen kind="movie" itemId={id} entryId={entryId} />;
}

export default function MovieEntryPage(props: PageProps<"/filmes/[id]/sessoes/[entryId]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <MovieEntry {...props} />
    </Suspense>
  );
}
