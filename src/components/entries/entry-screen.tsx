import { notFound } from "next/navigation";
import { EntryDetailView } from "@/components/entries/entry-detail";
import { getEntry } from "@/lib/entries";
import { todayISO } from "@/lib/format";
import { entryPath, type ItemKind } from "@/lib/kind-path";
import { guard } from "@/lib/redirect-if-needed";

/** Tela da visita (sessão, registro) para as três frentes. Visita de outro item ou tipo: 404. */
export async function EntryScreen({ kind, itemId, entryId }: { kind: ItemKind; itemId: string; entryId: string }) {
  const [, entry] = await Promise.all([guard(entryPath(kind, itemId, entryId)), getEntry(entryId)]);
  if (!entry || entry.item.id !== itemId || entry.item.kind !== kind) notFound();
  return <EntryDetailView entry={entry} today={todayISO()} />;
}
