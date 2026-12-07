import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import type { Member } from "@/lib/members";
import { Avatar } from "@/components/brand/avatar";
import { authorColor } from "@/lib/theme";
import { kindLabels } from "@/lib/kind-labels";
import type { ItemKind } from "@/lib/revalidate";

export type EntryView = {
  id: string;
  date: string;
  dish: string | null;
  note: string | null;
  negative: boolean;
  photo_url: string | null;
  author: Member;
};

type Props = {
  entries: EntryView[];
  /** Ação extra por visita (ex.: apagar), mostrada só quando devolve algo. */
  action?: (entry: EntryView) => ReactNode;
  kind?: ItemKind;
};

export function EntryList({ entries, action, kind = "restaurant" }: Props) {
  const labels = kindLabels(kind);
  if (entries.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {labels.empty}
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {entries.map((e) => (
        <li key={e.id} className="flex flex-col gap-2 rounded-xl bg-card p-4">
          <div className="flex items-center gap-2 text-sm">
            <span data-testid="author-avatar" className="shrink-0">
              <Avatar shape={e.author.shape} color={authorColor(e.author.color)} />
            </span>
            <span className="font-medium">{e.author.display_name}</span>
            <span className="text-muted-foreground">
              {labels.datePrefix}
              {formatDate(e.date)}
            </span>
            {e.negative && (
              <Badge variant="destructive" className="ml-auto">
                Ponto negativo
              </Badge>
            )}
            {action?.(e)}
          </div>
          {kind === "restaurant" && e.dish && <p className="text-sm font-medium">{e.dish}</p>}
          {e.note && <p className="whitespace-pre-line text-sm text-muted-foreground">{e.note}</p>}
          {e.photo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.photo_url} alt={labels.photoAlt} className="max-h-72 w-full rounded-md object-cover" />
          )}
        </li>
      ))}
    </ul>
  );
}
