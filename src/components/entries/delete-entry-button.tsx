"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteEntry } from "@/actions/entries";

export function DeleteEntryButton({ entryId }: { entryId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label="Apagar visita"
      disabled={pending}
      className="ml-auto p-1 text-muted-foreground hover:text-destructive"
      onClick={() => {
        if (confirm("Apagar esta visita?")) start(async () => void (await deleteEntry(entryId)));
      }}
    >
      <Trash2 className="size-4" />
    </button>
  );
}
