"use client";

import { useCallback, useState } from "react";
import { EntryForm } from "@/components/entries/entry-form";
import { Button } from "@/components/ui/button";
import { kindLabels } from "@/lib/kind-labels";
import type { ItemKind } from "@/lib/revalidate";

export function AddEntry({
  itemId,
  today,
  kind = "restaurant",
}: {
  itemId: string;
  today: string;
  kind?: ItemKind;
}) {
  const [open, setOpen] = useState(false);
  // Chave nova a cada abertura: o formulário volta limpo.
  const [round, setRound] = useState(0);
  const close = useCallback(() => {
    setOpen(false);
    setRound((r) => r + 1);
  }, []);
  if (!open) return <Button onClick={() => setOpen(true)}>{kindLabels(kind).addEntry}</Button>;
  return (
    <div className="flex flex-col gap-2">
      <EntryForm key={round} itemId={itemId} today={today} onDone={close} kind={kind} />
      <Button variant="ghost" onClick={close}>
        Cancelar
      </Button>
    </div>
  );
}
