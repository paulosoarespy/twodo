import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/page-skeletons";
import { AddEntry } from "@/components/entries/add-entry";
import { DeleteEntryButton } from "@/components/entries/delete-entry-button";
import { EntryList } from "@/components/entries/entry-list";
import { RateButton } from "@/components/ratings/rate-button";
import { RatingSummary } from "@/components/ratings/rating-summary";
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
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 p-4">
      <Link href={`/filmes?lista=${item.status}`} className="text-sm text-muted-foreground">
        ← Filmes
      </Link>
      <MovieHeader item={item} />
      {meta.overview && <p className="text-sm whitespace-pre-line text-neutro-800">{meta.overview}</p>}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Nota</h2>
        {item.status === "done" ? (
          <>
            <RatingSummary
              kind="movie"
              ratings={item.ratings}
              pendingAuthors={item.pendingAuthors}
              visitCount={item.watch_count}
              externalRating={meta.tmdb_rating}
              externalLabel="TMDB"
              memberCount={members.length}
            />
            <RateButton
              kind="movie"
              itemId={item.id}
              visitCount={item.watch_count}
              mine={item.ratings.find((r) => r.author.id === userId)?.criteria}
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Marque como assistido para dar nota</p>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sessões</h2>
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
