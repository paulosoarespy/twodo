import Link from "next/link";
import { Heart, Shuffle } from "lucide-react";
import { DecideButton } from "@/components/decide/decide-button";

type DecideItem = { id: string; title: string; image_url: string | null; subtitle?: string | null };

const CARD = "flex flex-1 flex-col gap-3 rounded-card bg-card p-4 text-left shadow-soft";

/** Match (só com par) e "Decide por nós" (sorteio da fila de filmes). */
export function MatchDecide({ hasPartner, decideItems }: { hasPartner: boolean; decideItems: DecideItem[] }) {
  if (!hasPartner && decideItems.length === 0) return null;
  return (
    <div className="flex gap-3 px-5">
      {hasPartner && (
        <Link href="/match" className={CARD}>
          <Heart className="size-6 text-primary-strong" aria-hidden="true" />
          <span className="flex flex-col">
            <span className="text-body-strong">Match</span>
            <span className="text-meta text-muted-foreground">Escolham juntos</span>
          </span>
        </Link>
      )}
      {decideItems.length > 0 && (
        <DecideButton items={decideItems} kind="movie" className={CARD}>
          <Shuffle className="size-6 text-primary-strong" aria-hidden="true" />
          <span className="flex flex-col">
            <span className="text-body-strong">Decide por nós</span>
            <span className="text-meta text-muted-foreground">Sorteio da fila</span>
          </span>
        </DecideButton>
      )}
    </div>
  );
}
