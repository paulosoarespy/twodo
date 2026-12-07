import Link from "next/link";
import { Film, Plane, Sparkles, UtensilsCrossed } from "lucide-react";
import { Avatar } from "@/components/brand/avatar";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { kindLabels } from "@/lib/kind-labels";
import { kindPath, type ItemKind } from "@/lib/revalidate";
import { authorColor } from "@/lib/theme";
import type { TimelineEvent } from "@/lib/timeline-rules";

const KIND: Record<ItemKind, { label: string; icon: typeof Film }> = {
  restaurant: { label: "Visita", icon: UtensilsCrossed },
  movie: { label: "Sessão", icon: Film },
  experience: { label: "Experiência", icon: Sparkles },
};

export function TimelineEventCard({ event }: { event: TimelineEvent }) {
  if (event.type === "trip") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-card p-4 text-sm">
        <Plane className="size-5 shrink-0 text-primary-strong" aria-hidden="true" />
        <Link href={`/viagens/${event.id}`} className="font-medium hover:underline">
          Viagem para {event.destination}
        </Link>
        <span className="ml-auto text-muted-foreground">{formatDate(event.date)}</span>
      </div>
    );
  }

  const { label, icon: Icon } = KIND[event.kind] ?? KIND.restaurant;
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-card p-4 text-sm">
      <div className="flex items-center gap-2">
        <Icon className="size-5 shrink-0 text-primary-strong" aria-hidden="true" />
        <Link href={`${kindPath(event.kind)}/${event.item.id}`} className="min-w-0 truncate font-medium hover:underline">
          {event.item.title}
        </Link>
        <span className="ml-auto shrink-0 text-muted-foreground">{formatDate(event.date)}</span>
      </div>
      <div className="flex items-center gap-2 text-muted-foreground">
        <Avatar shape={event.author.shape} color={authorColor(event.author.color)} />
        <span className="font-medium text-foreground">{event.author.display_name}</span>
        <span>{label}</span>
        {event.negative && (
          <Badge variant="destructive" className="ml-auto">
            Ponto negativo
          </Badge>
        )}
      </div>
      {event.kind === "restaurant" && event.dish && <p className="font-medium">{event.dish}</p>}
      {event.note && <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">{event.note}</p>}
      {event.photo_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.photo_url}
          alt={kindLabels(event.kind).photoAlt}
          loading="lazy"
          className="max-h-56 w-full rounded-md object-cover"
        />
      )}
    </div>
  );
}
