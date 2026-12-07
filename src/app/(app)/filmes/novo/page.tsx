import Link from "next/link";
import { Suspense } from "react";
import { HomeSkeleton } from "@/components/page-skeletons";
import { MovieSearch } from "@/components/movies/movie-search";
import { guard } from "@/lib/redirect-if-needed";

async function NewMovie() {
  await guard("/filmes/novo");
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/filmes" className="text-sm text-muted-foreground">
        ← Filmes
      </Link>
      <h1 className="font-serif text-4xl italic">Adicionar filme</h1>
      <MovieSearch />
    </main>
  );
}

export default function NewMoviePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <NewMovie />
    </Suspense>
  );
}
