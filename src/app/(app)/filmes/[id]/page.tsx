import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/page-skeletons";
import { AddEntry } from "@/components/entries/add-entry";
import { DeleteEntryButton } from "@/components/entries/delete-entry-button";
import { EntryList } from "@/components/entries/entry-list";
import { CoupleScore, coupleScoreProps } from "@/components/kit/couple-score";
import { RateButton } from "@/components/ratings/rate-button";
import { MovieHeader } from "@/components/movies/movie-header";
import { todayISO } from "@/lib/format";
import { getMovieDetail, movieMeta } from "@/lib/movies";
import { guard } from "@/lib/redirect-if-needed";

async function Movie({ params }: PageProps<"/filmes/[id]">) {
  const { id } = await params;
  const [{ userId, members }, item] = await Promise.all([guard(`/filmes/${id}`), getMovieDetail(id)]);
  if (!item) notFound();
  const meta = movieMeta(item);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-9 pb-4">
      <MovieHeader item={item} />
      {meta.overview && <p className="text-body px-5 whitespace-pre-line">{meta.overview}</p>}
      {item.status === "done" && (
        <section className="flex flex-col gap-3">
          <CoupleScore {...coupleScoreProps(item.ratings, item.pendingAuthors, members, item.watch_count)} />
          <div className="px-5">
            <RateButton
              kind="movie"
              itemId={item.id}
              visitCount={item.watch_count}
              mine={item.ratings.find((r) => r.author.id === userId)?.criteria}
            />
          </div>
        </section>
      )}
      <section className="flex flex-col gap-3 px-5">
        <h2 className="text-legenda px-4 text-muted-foreground uppercase">Sessões</h2>
        <AddEntry kind="movie" itemId={item.id} today={todayISO()} />
        <EntryList
          kind="movie"
          entries={item.entries}
          action={(e) => (e.author.id === userId ? <DeleteEntryButton entryId={e.id} kind="movie" /> : null)}
        />
      </section>
    </main>
  );
}

export default function MoviePage(props: PageProps<"/filmes/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Movie {...props} />
    </Suspense>
  );
}
