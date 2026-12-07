import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { DetailSkeleton } from "@/components/page-skeletons";
import { AddEntry } from "@/components/entries/add-entry";
import { DeleteEntryButton } from "@/components/entries/delete-entry-button";
import { EntryList } from "@/components/entries/entry-list";
import { InTrips } from "@/components/trips/in-trips";
import { tripsForItem } from "@/lib/trips";
import { ExperienceActions } from "@/components/experiences/experience-actions";
import { ExperienceRating } from "@/components/experiences/experience-rating";
import { FavoriteButton } from "@/components/restaurants/favorite-button";
import { todayISO } from "@/lib/format";
import { experienceMeta, getExperienceDetail } from "@/lib/experiences";
import { guard } from "@/lib/redirect-if-needed";

async function Experience({ params }: PageProps<"/experiencias/[id]">) {
  const { id } = await params;
  const [{ userId, members }, item, trips] = await Promise.all([
    guard(`/experiencias/${id}`),
    getExperienceDetail(id),
    tripsForItem(id),
  ]);
  if (!item) notFound();
  const meta = experienceMeta(item);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 p-4">
      <Link href={`/experiencias?lista=${item.status}`} className="text-sm text-muted-foreground">
        ← Experiências
      </Link>
      <header className="flex flex-col gap-2">
        <div className="flex items-start gap-1">
          <h1 className="flex-1 font-serif text-3xl italic">{item.title}</h1>
          <FavoriteButton itemId={item.id} favorite={item.favorite} />
          <ExperienceActions itemId={item.id} status={item.status} />
        </div>
        {meta.place && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-4" aria-hidden="true" />
            {meta.place}
          </p>
        )}
        {meta.link && (
          <a
            href={meta.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-sm text-primary-strong underline"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            Abrir link
          </a>
        )}
        <InTrips trips={trips} />
      </header>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Nota</h2>
        <ExperienceRating
          status={item.status}
          itemId={item.id}
          doneCount={item.done_count}
          ratings={item.ratings}
          pendingAuthors={item.pendingAuthors}
          memberCount={members.length}
          userId={userId}
        />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Registros</h2>
        <AddEntry kind="experience" itemId={item.id} today={todayISO()} />
        <EntryList
          kind="experience"
          entries={item.entries}
          action={(e) => (e.author.id === userId ? <DeleteEntryButton entryId={e.id} kind="experience" /> : null)}
        />
      </section>
    </main>
  );
}

export default function ExperiencePage(props: PageProps<"/experiencias/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Experience {...props} />
    </Suspense>
  );
}
