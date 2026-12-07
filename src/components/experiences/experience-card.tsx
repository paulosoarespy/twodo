import Link from "next/link";
import { Heart, MapPin } from "lucide-react";
import { formatScore } from "@/lib/ratings";

export type ExperienceCardData = {
  id: string;
  title: string;
  favorite: boolean;
  metadata: unknown;
  score: number | null;
  done_count: number;
};

export function ExperienceCard({ experience }: { experience: ExperienceCardData }) {
  const meta = (experience.metadata ?? {}) as { place?: string | null };
  return (
    <li>
      <Link href={`/experiencias/${experience.id}`} className="flex flex-col gap-1 rounded-xl bg-card p-4">
        <div className="flex items-start gap-2">
          <p className="flex-1 font-medium">{experience.title}</p>
          {experience.favorite && <Heart aria-label="Favorito" className="size-4 fill-primary text-primary" />}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {meta.place && (
            <span className="flex items-center gap-1">
              <MapPin className="size-3" aria-hidden="true" />
              {meta.place}
            </span>
          )}
          {experience.done_count > 0 && <span>Feito {experience.done_count}×</span>}
          {experience.score != null && (
            <span className="ml-auto rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary-strong">
              {formatScore(experience.score)}
            </span>
          )}
        </div>
      </Link>
    </li>
  );
}
