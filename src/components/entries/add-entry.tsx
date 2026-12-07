"use client";

import { useCallback, useState } from "react";
import { EntryForm } from "@/components/entries/entry-form";
import { Button } from "@/components/ui/button";

export function AddEntry({
  itemId,
  today,
  kind = "restaurant",
}: {
  itemId: string;
  today: string;
  kind?: "restaurant" | "movie";
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (!open) return <Button onClick={() => setOpen(true)}>{kind === "movie" ? "Marcar como assistido" : "Registrar visita"}</Button>;
  return (
    <div className="flex flex-col gap-2">
      <EntryForm itemId={itemId} today={today} onDone={close} kind={kind} />
      <Button variant="ghost" onClick={close}>
        Cancelar
      </Button>
    </div>
  );
}
