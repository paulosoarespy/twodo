import { formatRating } from "@/lib/format";
import type { RatingView } from "@/lib/items";
import { formatScore, memberScore, spaceScore } from "@/lib/ratings";

type Props = {
  ratings: RatingView[];
  visitCount: number;
  googleRating: number | null | undefined;
  memberCount: number;
};

export function RatingSummary({ ratings, visitCount, googleRating, memberCount }: Props) {
  const score = spaceScore(ratings, visitCount);
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex items-end gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Nota de vocês</p>
          <p className="text-3xl font-semibold">{score == null ? "–" : formatScore(score)}</p>
        </div>
        {googleRating != null && (
          <div>
            <p className="text-xs text-muted-foreground">Google</p>
            <p className="text-xl">{formatRating(googleRating)}</p>
          </div>
        )}
        <p className="ml-auto text-xs text-muted-foreground">
          {ratings.length} de {Math.max(memberCount, 1)} avaliaram
        </p>
      </div>
      {ratings.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {ratings.map((r) => (
            <li key={r.author.id} className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: r.author.color ?? undefined }}
              />
              <span>
                {r.author.icon} {r.author.display_name}
              </span>
              <span className="ml-auto font-medium">
                {formatScore(memberScore(r.criteria, visitCount))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
