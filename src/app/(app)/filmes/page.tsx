import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { MovieCard } from "@/components/movies/movie-card";
import { guard } from "@/lib/redirect-if-needed";
import { countMovies, listMovies, parseMovieList, type MovieList } from "@/lib/movies";
import { cn } from "@/lib/utils";
import { DecideButton } from "@/components/decide/decide-button";

const LISTS: { key: MovieList; label: string }[] = [
  { key: "want", label: "Quero assistir" },
  { key: "done", label: "Assistidos" },
  { key: "rewatch", label: "Rever" },
  { key: "favorite", label: "Favoritos" },
];

async function Movies({ searchParams }: PageProps<"/filmes">) {
  const list = parseMovieList((await searchParams).lista);
  // Sessão e dados em paralelo: o RLS já limita os dados; o guard só decide o redirecionamento.
  const [, items, counts] = await Promise.all([guard("/filmes"), listMovies(list), countMovies()]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-4xl italic">Filmes</h1>
        <Link href="/filmes/novo" className={buttonVariants({ size: "sm" })}>
          Adicionar
        </Link>
      </header>

      {list === "want" && (
        <div className="flex gap-2">
          <DecideButton kind="movie" items={items.map((i) => ({ id: i.id, title: i.title, image_url: i.image_url }))} />
          <Link href="/match?tipo=movie" className={buttonVariants({ size: "sm", variant: "outline" })}>
            Match
          </Link>
        </div>
      )}

      <nav aria-label="Listas" className="flex gap-1 overflow-x-auto text-sm">
        {LISTS.map((l) => (
          <Link
            key={l.key}
            href={`/filmes?lista=${l.key}`}
            aria-current={l.key === list ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-3 py-2 font-semibold",
              l.key === list ? "bg-primary text-primary-foreground" : "bg-neutro-100 text-neutro-900",
            )}
          >
            {l.label} ({counts[l.key]})
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-muted-foreground">
          <p>Nenhum filme aqui ainda.</p>
          <Link href="/filmes/novo" className={buttonVariants()}>
            Adicionar filme
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4">
          {items.map((m) => (
            <MovieCard key={m.id} movie={m} />
          ))}
        </ul>
      )}
    </main>
  );
}

export default function MoviesPage(props: PageProps<"/filmes">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Movies {...props} />
    </Suspense>
  );
}
