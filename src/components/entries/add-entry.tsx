"use client";

import { useCallback, useState } from "react";
import { EntryForm } from "@/components/entries/entry-form";
import { Button } from "@/components/ui/button";

export function AddEntry({ itemId, today }: { itemId: string; today: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (!open) return <Button onClick={() => setOpen(true)}>Registrar visita</Button>;
  return (
    <div className="flex flex-col gap-2">
      <EntryForm itemId={itemId} today={today} onDone={close} />
      <Button variant="ghost" onClick={close}>
        Cancelar
      </Button>
    </div>
  );
}
