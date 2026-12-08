"use client";

import Link from "next/link";
import { Heart, X } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { swipeItem } from "@/actions/match";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { kindPath, type ItemKind } from "@/lib/kind-path";

export type DeckItem = { id: string; title: string; image_url: string | null; subtitle: string | null };

// Sem gesto de arrastar hoje (só botões); o gesto chega na 12c com `touch-action: pan-y`.
export function SwipeDeck({ items, kind }: { items: DeckItem[]; kind: ItemKind }) {
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<DeckItem | null>(null);
  const [, start] = useTransition();
  const current = items[index] ?? null;

  const choose = useCallback(
    (choice: "like" | "pass") => {
      if (!current) return;
      const at = index;
      setError(null);
      setIndex(at + 1); // avança sem esperar o servidor
      start(async () => {
        const r = await swipeItem(current.id, choice);
        if (r.error) {
          setIndex(at);
          setError(r.error);
        } else if (r.matched) {
          setMatch(current);
        }
      });
    },
    [current, index],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") choose("pass");
      if (e.key === "ArrowRight") choose("like");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose]);

  return (
    <div className="flex flex-col gap-3">
      {current ? (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-card p-4 text-center">
          {current.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={current.image_url} alt="" className="max-h-72 rounded-lg object-cover" />
          )}
          <h3 className="text-title-1">{current.title}</h3>
          {current.subtitle && <p className="text-sm text-muted-foreground">{current.subtitle}</p>}
          <div className="flex gap-3">
            <Button variant="outline" size="lg" onClick={() => choose("pass")}>
              <X className="size-5" aria-hidden="true" />
              Passo
            </Button>
            <Button size="lg" onClick={() => choose("like")}>
              <Heart className="size-5" aria-hidden="true" />
              Curti
            </Button>
          </div>
        </div>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Vocês já passaram por tudo. Novos itens aparecem aqui.
        </p>
      )}
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
      <Dialog open={match !== null} onOpenChange={(o) => !o && setMatch(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deu match!</DialogTitle>
          </DialogHeader>
          <p className="text-center text-title-1">{match?.title}</p>
          {match && (
            <Link href={`${kindPath(kind)}/${match.id}`} className={buttonVariants({ className: "self-center" })}>
              Ver
            </Link>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
