import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/page-skeletons";
import { X } from "lucide-react";
import { GlassIconLink } from "@/components/kit/glass-icon-link";
import { SegmentedNav } from "@/components/kit/segmented-nav";
import { SwipeDeck } from "@/components/match/swipe-deck";
import { UnseenMatchesSlot } from "@/components/match/unseen-matches-slot";
import { toShape } from "@/lib/avatar-shapes";
import { guard } from "@/lib/redirect-if-needed";
import { getMatches, getSwipeQueue } from "@/lib/match";
import { MATCH_KINDS, parseMatchKind, toDeckItem } from "@/lib/match-rules";
import { kindPath } from "@/lib/revalidate";

async function Match({ searchParams }: PageProps<"/match">) {
  const kind = parseMatchKind((await searchParams).tipo);
  const [{ members, userId }, queue, matches] = await Promise.all([guard("/match"), getSwipeQueue(kind), getMatches(kind)]);
  const alone = members.length < 2;
  const meRow = members.find((m) => m.id === userId);
  const partnerRow = members.find((m) => m.id !== userId);
  const person = (m: typeof meRow) => ({ shape: toShape(m?.shape), color: m?.color ?? null });
  const label = MATCH_KINDS.find((k) => k.key === kind)?.label ?? "";

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-5 pt-[calc(env(safe-area-inset-top)+16px)]">
      {!alone && (
        <Suspense fallback={null}>
          <UnseenMatchesSlot />
        </Suspense>
      )}
      <header className="flex items-center gap-3">
        <GlassIconLink href="/" label="Fechar" icon={X} />
        <h1 className="text-title-1">Match</h1>
      </header>
      <SegmentedNav
        label="Tipos"
        items={MATCH_KINDS.map((k) => ({ href: `/match?tipo=${k.key}`, label: k.label, current: k.key === kind }))}
      />

      {alone ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          O match precisa de duas pessoas. Convide alguém pela tela inicial.
        </p>
      ) : (
        <>
          <section className="flex flex-col gap-2">
                        <SwipeDeck
              key={kind}
              kind={kind}
              kindLabel={label}
              me={person(meRow)}
              partner={person(partnerRow)}
              items={queue.map(toDeckItem)}
            />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-title-2">Deu match</h2>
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
