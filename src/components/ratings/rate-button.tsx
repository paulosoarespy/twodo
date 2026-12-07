"use client";

import type { ItemKind } from "@/lib/revalidate";
import { useCallback, useEffect, useState } from "react";
import { RatingForm } from "@/components/ratings/rating-form";
import { Button } from "@/components/ui/button";
import type { Criteria, MovieCriteria } from "@/lib/ratings";

type Props = {
  itemId: string;
  visitCount: number;
  mine?: Criteria | MovieCriteria;
  kind: ItemKind;
};

export function RateButton({ itemId, visitCount, mine, kind }: Props) {
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const done = useCallback((s: { revealed: boolean }) => {
    setOpen(false);
    if (s.revealed) setRevealed(true);
  }, []);

  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setRevealed(false), 4000);
    return () => clearTimeout(t);
  }, [revealed]);

  return (
    <div className="flex flex-col gap-2">
      {revealed && (
        <button
          type="button"
          role="status"
          onClick={() => setRevealed(false)}
          className="rounded-lg bg-primary/15 p-3 text-center font-semibold text-primary motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-300"
        >
          Notas reveladas!
        </button>
      )}
      {open ? (
        <>
          <RatingForm itemId={itemId} visitCount={visitCount} initial={mine} onDone={done} kind={kind} />
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
        </>
      ) : (
        <Button variant="outline" onClick={() => setOpen(true)}>
          {mine ? "Editar minha avaliação" : "Avaliar"}
        </Button>
      )}
    </div>
  );
}
