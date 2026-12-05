"use client";

import { useCallback, useState } from "react";
import { RatingForm } from "@/components/ratings/rating-form";
import { Button } from "@/components/ui/button";
import type { Criteria } from "@/lib/ratings";

type Props = { itemId: string; visitCount: number; mine?: Criteria };

export function RateButton({ itemId, visitCount, mine }: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        {mine ? "Editar minha avaliação" : "Avaliar"}
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <RatingForm itemId={itemId} visitCount={visitCount} initial={mine} onDone={close} />
      <Button variant="ghost" onClick={close}>
        Cancelar
      </Button>
    </div>
  );
}
