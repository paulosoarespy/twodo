"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteEntry, deleteEntryPhoto } from "@/actions/entries";
import { Avatar } from "@/components/brand/avatar";
import { EntryForm } from "@/components/entries/entry-form";
import { PhotoViewer } from "@/components/entries/photo-viewer";
import { GlassIconLink } from "@/components/kit/glass-icon-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { EntryDetail } from "@/lib/entries";
import { formatLongDate } from "@/lib/format";
import { kindLabels } from "@/lib/kind-labels";
import { kindPath } from "@/lib/kind-path";
import { memberColor } from "@/lib/members";
import { PHOTOS_PER_PERSON } from "@/lib/photos";

/** Tela da visita: a data, as fotos do dia e um bloco por pessoa com prato e comentário. */
export function EntryDetailView({ entry, today }: { entry: EntryDetail; today: string }) {
  const router = useRouter();
  const labels = kindLabels(entry.item.kind);
  const itemHref = `${kindPath(entry.item.kind)}/${entry.item.id}`;
  const myNote = entry.notes.find((n) => n.mine) ?? null;
  const myPhotos = entry.photos.filter((p) => p.mine).length;
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function removeEntry() {
    if (!confirm(labels.confirmDelete)) return;
    setError(null);
    start(async () => {
      try {
        const r = await deleteEntry(entry.id);
        if (r.error) setError(r.error);
        else router.push(itemHref);
      } catch {
        setError("Sem conexão. Tente de novo.");
      }
    });
  }

  function removePhoto(id: string) {
    if (!confirm("Apagar esta foto?")) return;
    setError(null);
    start(async () => {
      try {
        const r = await deleteEntryPhoto(id);
        if (r.error) setError(r.error);
        else setViewing(null);
      } catch {
        setError("Sem conexão. Tente de novo.");
      }
    });
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-4">
      <header className="flex items-center gap-3">
        <GlassIconLink href={itemHref} label={`Voltar para ${entry.item.title}`} icon={ChevronLeft} />
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-meta text-muted-foreground">{entry.item.title}</p>
          <h1 className="text-title-2">{formatLongDate(entry.date, today)}</h1>
        </div>
      </header>

      {entry.negative && (
        <Badge variant="destructive" className="self-start">
          Ponto negativo
        </Badge>
      )}

      {entry.photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-1.5">
          {entry.photos.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                aria-label={`Abrir foto ${i + 1}`}
                onClick={() => setViewing(i)}
                className="block aspect-square w-full overflow-hidden rounded-md bg-sunken"
              >
                {p.url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.url} alt="" className="size-full object-cover" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <section className="flex flex-col gap-3">
        {entry.notes.map((n) => (
          <article key={n.id} data-testid="entry-note" className="flex flex-col gap-2 rounded-card bg-card p-4 shadow-soft">
            <div className="flex items-center gap-2">
              <Avatar shape={n.author.shape} color={memberColor(n.author)} />
              <span data-testid="note-author" className="text-body-strong">
                {n.author.display_name}
              </span>
              {n.mine && !editing && (
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setEditing(true)}>
                  Editar
                </Button>
              )}
            </div>
            {entry.item.kind === "restaurant" && n.dish && <p className="text-body-strong">{n.dish}</p>}
            {n.note && <p className="text-body whitespace-pre-line text-muted-foreground">{n.note}</p>}
          </article>
        ))}

        {editing ? (
          <div className="flex flex-col gap-2">
            <EntryForm
              itemId={entry.item.id}
              today={today}
              kind={entry.item.kind}
              entryId={entry.id}
              initialNote={myNote?.note ?? ""}
              initialDish={myNote?.dish ?? ""}
              photosLeft={Math.max(0, PHOTOS_PER_PERSON - myPhotos)}
              onDone={() => setEditing(false)}
            />
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
          </div>
        ) : (
          !myNote && (
            <Button variant="soft" onClick={() => setEditing(true)}>
              Adicionar seu comentário
            </Button>
          )
        )}
      </section>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {entry.mine && (
        <Button variant="ghost" className="text-destructive" disabled={pending} onClick={removeEntry}>
          {labels.deleteEntry}
        </Button>
      )}

      {viewing !== null && (
        <PhotoViewer
          photos={entry.photos.map((p, i) => ({
            id: p.id,
            url: p.url,
            mine: p.mine,
            alt: `${labels.photoAlt} ${i + 1}, de ${p.author.display_name ?? "Ex-membro"}`,
          }))}
          start={viewing}
          onClose={() => setViewing(null)}
          onDelete={(p) => removePhoto(p.id)}
        />
      )}
    </main>
  );
}
