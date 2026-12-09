import { Camera, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/brand/avatar";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { kindLabels } from "@/lib/kind-labels";
import { entryPath } from "@/lib/kind-path";
import { memberColor, type Member } from "@/lib/members";
import type { ItemKind } from "@/lib/revalidate";

/** Linha da lista de visitas: a visita, quem comentou e a capa. */
export type EntryView = {
  id: string;
  date: string;
  negative: boolean;
  /** Quem registrou. */
  author: Member;
  /** Quem comentou, na ordem dos comentários. */
  commenters: Member[];
  /** Comentário que representa a visita: o de quem registrou, ou o primeiro. */
  note: string | null;
  dish: string | null;
  photo_count: number;
  cover_url: string | null;
};

type Props = {
  entries: EntryView[];
  itemId: string;
  kind?: ItemKind;
};

/** Visitas do item; cada linha abre a tela da visita com os comentários e as fotos do dia. */
export function EntryList({ entries, itemId, kind = "restaurant" }: Props) {
  const labels = kindLabels(kind);
  if (entries.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{labels.empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {entries.map((e) => {
        const people = e.commenters.length > 0 ? e.commenters : [e.author];
        const preview = [kind === "restaurant" ? e.dish : null, e.note].filter(Boolean).join(" · ");
        return (
          <li key={e.id}>
            <Link
              href={entryPath(kind, itemId, e.id)}
              className="flex items-center gap-3 rounded-card bg-card p-3 shadow-soft"
            >
              <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-md bg-sunken">
                {e.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.cover_url} alt={labels.photoAlt} className="size-full object-cover" />
                ) : (
                  <Camera className="size-5 text-muted-foreground" aria-hidden="true" />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-center gap-2">
                  <span className="text-body-strong">
                    {labels.datePrefix}
                    {formatDate(e.date)}
                  </span>
                  {e.negative && <Badge variant="destructive">Ponto negativo</Badge>}
                </span>
                {preview && <span className="line-clamp-1 text-sm text-muted-foreground">{preview}</span>}
                <span className="flex items-center gap-2 text-meta text-muted-foreground">
                  <span className="flex -space-x-1.5">
                    {people.map((p, i) => (
                      <span key={`${p.id}-${i}`} data-testid="author-avatar" title={p.display_name ?? undefined}>
                        <Avatar shape={p.shape} color={memberColor(p)} size={22} />
                      </span>
                    ))}
                  </span>
                  {e.photo_count > 0 && (
                    <span>
                      {e.photo_count} {e.photo_count === 1 ? "foto" : "fotos"}
                    </span>
                  )}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
