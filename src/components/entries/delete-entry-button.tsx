"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteEntry } from "@/actions/entries";
import { kindLabels } from "@/lib/kind-labels";
import type { ItemKind } from "@/lib/revalidate";

export function DeleteEntryButton({ entryId, kind = "restaurant" }: { entryId: string; kind?: ItemKind }) {
  const labels = kindLabels(kind);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={labels.deleteEntry}
      disabled={pending}
      className="ml-auto p-1 text-muted-foreground hover:text-destructive"
      onClick={() => {
        if (confirm(labels.confirmDelete)) start(async () => void (await deleteEntry(entryId)));
      }}
    >
      <Trash2 className="size-4" />
    </button>
  );
}
