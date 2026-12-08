import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, MapPin, Sparkles } from "lucide-react";
import { CategoryChip } from "@/components/kit/category-chip";
import { DetailHero, GlassSlot } from "@/components/kit/detail-hero";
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
    <main className="mx-auto flex w-full max-w-md flex-col gap-9 pb-4">
      <DetailHero
        imageUrl={item.image_url}
        fallback={
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center bg-cat-experiencias-suave text-cat-experiencias"
          >
            <Sparkles className="size-24" />
          </div>
        }
        backHref={`/experiencias?lista=${item.status}`}
        title={item.title}
        meta={
          meta.place || meta.link ? (
            <div className="flex flex-col gap-1">
              {meta.place && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-4" aria-hidden="true" />
                  {meta.place}
                </span>
              )}
              {meta.link && (
                <a
                  href={meta.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary-strong underline"
                >
                  <ExternalLink className="size-4" aria-hidden="true" />
                  Abrir link
                </a>
              )}
            </div>
          ) : null
        }
        chips={
          <>
            <CategoryChip kind="experience" />
            <span className="inline-flex h-6 items-center rounded-full bg-primary-soft px-2 text-legenda text-primary-strong">
              {item.status === "want" ? "Quero fazer" : "Já fizemos"}
            </span>
          </>
        }
        actions={null}
        menu={
          <>
            <GlassSlot>
              <FavoriteButton itemId={item.id} favorite={item.favorite} />
            </GlassSlot>
            <GlassSlot>
              <ExperienceActions itemId={item.id} status={item.status} />
            </GlassSlot>
          </>
        }
      />
      <div className="px-5 empty:hidden">
        <InTrips trips={trips} />
      </div>
      <section className="flex flex-col gap-3">
        <ExperienceRating
          status={item.status}
          itemId={item.id}
          doneCount={item.done_count}
          ratings={item.ratings}
          pendingAuthors={item.pendingAuthors}
          members={members}
          userId={userId}
        />
      </section>
      <section className="flex flex-col gap-3 px-5">
        <h2 className="text-legenda px-4 text-muted-foreground uppercase">
          Registros
        </h2>
        <AddEntry kind="experience" itemId={item.id} today={todayISO()} />
        <EntryList
          kind="experience"
          entries={item.entries}
          action={(e) =>
            e.author.id === userId ? (
              <DeleteEntryButton entryId={e.id} kind="experience" />
            ) : null
          }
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
