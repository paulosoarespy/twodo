import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/page-skeletons";
import { SwipeDeck } from "@/components/match/swipe-deck";
import { guard } from "@/lib/redirect-if-needed";
import { getMatches, getSwipeQueue } from "@/lib/match";
import { MATCH_KINDS, parseMatchKind, toDeckItem } from "@/lib/match-rules";
import { kindPath } from "@/lib/revalidate";
import { cn } from "@/lib/utils";

async function Match({ searchParams }: PageProps<"/match">) {
  const kind = parseMatchKind((await searchParams).tipo);
  const [{ members }, queue, matches] = await Promise.all([guard("/match"), getSwipeQueue(kind), getMatches(kind)]);
  const alone = members.length < 2;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <h1 className="font-serif text-4xl italic">Match</h1>
      <nav aria-label="Tipos" className="flex gap-1 overflow-x-auto text-sm">
        {MATCH_KINDS.map((k) => (
          <Link
            key={k.key}
            href={`/match?tipo=${k.key}`}
            aria-current={k.key === kind ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-3 py-2 font-semibold",
              k.key === kind ? "bg-primary text-primary-foreground" : "bg-neutro-100 text-neutro-900",
            )}
          >
            {k.label}
          </Link>
        ))}
      </nav>

      {alone ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          O match precisa de duas pessoas. Convide alguém pela tela inicial.
        </p>
      ) : (
        <>
          <section className="flex flex-col gap-2">
            <h2 className="font-serif text-2xl italic">Para escolher</h2>
            <SwipeDeck key={kind} kind={kind} items={queue.map(toDeckItem)} />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="font-serif text-2xl italic">Deu match</h2>
            {matches.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum match ainda.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {matches.map(toDeckItem).map((m) => (
                  <li key={m.id}>
                    <Link
                      href={`${kindPath(kind)}/${m.id}`}
                      className="flex flex-col rounded-xl bg-card p-4 text-sm hover:bg-muted"
                    >
                      <span className="font-medium">{m.title}</span>
                      {m.subtitle && <span className="text-muted-foreground">{m.subtitle}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default function MatchPage(props: PageProps<"/match">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Match {...props} />
    </Suspense>
  );
}
