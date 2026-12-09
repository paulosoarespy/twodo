import { Suspense } from "react";
import { EntryScreen } from "@/components/entries/entry-screen";
import { DetailSkeleton } from "@/components/page-skeletons";

async function ExperienceEntry({ params }: PageProps<"/experiencias/[id]/registros/[entryId]">) {
  const { id, entryId } = await params;
  return <EntryScreen kind="experience" itemId={id} entryId={entryId} />;
}

export default function ExperienceEntryPage(props: PageProps<"/experiencias/[id]/registros/[entryId]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ExperienceEntry {...props} />
    </Suspense>
  );
}
