import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/page-skeletons";
import { AddEntry } from "@/components/entries/add-entry";
import { DeleteEntryButton } from "@/components/entries/delete-entry-button";
import { EntryList } from "@/components/entries/entry-list";
import { todayISO } from "@/lib/format";
import { RateButton } from "@/components/ratings/rate-button";
import { CoupleScore, coupleScoreProps } from "@/components/kit/couple-score";
import { meta, spaceTags } from "@/lib/items";
import { TagEditor } from "@/components/restaurants/tag-editor";
import { suggestTags } from "@/lib/tags";
import { InTrips } from "@/components/trips/in-trips";
import { tripsForItem } from "@/lib/trips";
import { RestaurantHeader } from "@/components/restaurants/restaurant-header";
import { getRestaurant } from "@/lib/items";
import { guard } from "@/lib/redirect-if-needed";

async function Restaurant({ params }: PageProps<"/restaurantes/[id]">) {
  const { id } = await params;
  const [{ userId, members }, item, tags, trips] = await Promise.all([
    guard(`/restaurantes/${id}`),
    getRestaurant(id),
    spaceTags(),
    tripsForItem(id),
  ]);
  if (!item) notFound();
  const negatives = item.entries.filter((e) => e.negative);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-9 pb-4">
      <RestaurantHeader item={item} />
      <div className="flex flex-col gap-3 px-5">
        <InTrips trips={trips} />
        <TagEditor
          itemId={item.id}
          tags={item.tags}
          suggestions={suggestTags(
            tags,
            meta(item).category ?? null,
            item.tags,
          )}
        />
      </div>
      <section className="flex flex-col gap-3">
        {item.status === "done" ? (
          <>
            <CoupleScore
              {...coupleScoreProps(
                item.ratings,
                item.pendingAuthors,
                members,
                item.visit_count,
              )}
            />
            <div className="px-5">
              <RateButton
                kind="restaurant"
                itemId={item.id}
                visitCount={item.visit_count}
                mine={
                  item.ratings.find((r) => r.author.id === userId)?.criteria
                }
              />
            </div>
          </>
        ) : (
          <p className="text-body px-5 text-muted-foreground">
            Registre uma visita para avaliar
          </p>
        )}
      </section>
      {negatives.length > 0 && (
        <section className="flex flex-col gap-3 px-5">
          <h2 className="text-legenda px-4 text-muted-foreground uppercase">
            Pontos negativos
          </h2>
          <EntryList entries={negatives} />
        </section>
      )}
      <section className="flex flex-col gap-3 px-5">
        <h2 className="text-legenda px-4 text-muted-foreground uppercase">
          Visitas
        </h2>
        <AddEntry itemId={item.id} today={todayISO()} />
        <EntryList
          entries={item.entries}
          action={(e) =>
            e.author.id === userId ? (
              <DeleteEntryButton entryId={e.id} kind="restaurant" />
            ) : null
          }
        />
      </section>
    </main>
  );
}

export default function RestaurantPage(props: PageProps<"/restaurantes/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Restaurant {...props} />
    </Suspense>
  );
}
