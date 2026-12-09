import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/page-skeletons";
import { MovieSearch } from "@/components/movies/movie-search";
import { guard } from "@/lib/redirect-if-needed";
import { spaceTmdbMovies } from "@/lib/movies";
import { cachedTrending } from "@/lib/tmdb-cache";

async function NewMovie() {
  const [, inList, trending] = await Promise.all([guard("/filmes/novo"), spaceTmdbMovies(), cachedTrending()]);
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/filmes" className="text-sm text-muted-foreground">
        ← Filmes
      </Link>
      <h1 className="text-title-1">Adicionar filme</h1>
      <MovieSearch inList={inList} trending={trending.ok ? trending.value : []} />
    </main>
  );
}

export default function NewMoviePage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <NewMovie />
    </Suspense>
  );
}
