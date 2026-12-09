import { Skeleton } from "@/components/ui/skeleton";

const main = "mx-auto flex w-full max-w-md flex-col gap-4 p-4";

/** Lista de uma frente: título, chips e grade de cards. */
export function ListSkeleton() {
  return (
    <main className={main} aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-10 w-40" />
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="aspect-[2/3] w-full rounded-xl" />
        ))}
      </div>
    </main>
  );
}

/** Detalhe de um item: cabeçalho com imagem, texto e blocos. */
export function DetailSkeleton() {
  return (
    <main className={main} aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-4 w-16" />
      <div className="flex gap-4">
        <Skeleton className="aspect-[2/3] w-28 rounded-xl" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </main>
  );
}

/** Home e telas simples: bloco central. */
export function HomeSkeleton() {
  return (
    <main
      className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8"
      aria-busy="true"
      aria-label="Carregando"
    >
      <Skeleton className="size-24 rounded-full" />
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-40 w-full max-w-md rounded-xl" />
    </main>
  );
}

/** Linha do tempo: título e cartões em coluna. */
export function TimelineSkeleton() {
  return (
    <main className={main} aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-5 w-32" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-24 w-full rounded-xl" />
      ))}
    </main>
  );
}

/** Formulários (novo, nova, editar, convidar): título e campos. */
export function FormSkeleton() {
  return (
    <main className={main} aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-12 w-full rounded-full" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
      <Skeleton className="h-12 w-full rounded-full" />
    </main>
  );
}
