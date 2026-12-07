import { Avatar } from "@/components/brand/avatar";
import { formatRating } from "@/lib/format";
import type { Criteria, MovieCriteria } from "@/lib/ratings";
import type { Member } from "@/lib/members";
import { formatScore, scoreOf } from "@/lib/ratings";
import { authorColor } from "@/lib/theme";

type RatingLike = { author: Member; criteria: Criteria | MovieCriteria; updated_at: string };

type Props = {
  ratings: RatingLike[];
  pendingAuthors: Member[];
  visitCount: number;
  /** Nota pública (Google 0–5 ou TMDB 0–10). */
  externalRating: number | null | undefined;
  externalLabel?: string;
  memberCount: number;
  kind?: "restaurant" | "movie" | "experience";
};

const colorOf = (m: Member) => authorColor(m.color);

function AuthorAvatar({ member }: { member: Member }) {
  return (
    <span data-testid="author-avatar" className="shrink-0">
      <Avatar shape={member.shape} color={colorOf(member)} size={20} />
    </span>
  );
}

export function RatingSummary({
  ratings,
  pendingAuthors,
  visitCount,
  externalRating,
  externalLabel = "Google",
  memberCount,
}: Props) {
  const score =
    pendingAuthors.length > 0 || ratings.length === 0
      ? null
      : ratings.reduce((acc, r) => acc + scoreOf(r.criteria, visitCount), 0) / ratings.length;
  const rated = ratings.length + pendingAuthors.length;
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-card p-4">
      <div className="flex items-end gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Nota de vocês</p>
          <p className="text-3xl font-semibold">{score == null ? "–" : formatScore(score)}</p>
        </div>
        {externalRating != null && (
          <div>
            <p className="text-xs text-muted-foreground">{externalLabel}</p>
            <p className="text-xl">{formatRating(externalRating)}</p>
          </div>
        )}
        <p className="ml-auto text-xs text-muted-foreground">
          {rated} de {Math.max(memberCount, 1)} avaliaram
        </p>
      </div>
      {rated > 0 && (
        <ul className="flex flex-col gap-2 text-sm">
          {ratings.map((r) => {
            const s = scoreOf(r.criteria, visitCount);
            const color = colorOf(r.author);
            return (
              <li key={r.author.id} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <AuthorAvatar member={r.author} />
                  <span>{r.author.display_name}</span>
                  <span data-testid="member-score" className="ml-auto text-lg font-semibold" style={{ color }}>
                    {formatScore(s)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    data-testid="member-bar"
                    className="h-full rounded-full"
                    style={{ width: `${(s / 5) * 100}%`, backgroundColor: color }}
                  />
                </div>
              </li>
            );
          })}
          {pendingAuthors.map((m) => (
            <li key={m.id} data-testid="pending-author" className="flex items-center gap-2 text-muted-foreground">
              <AuthorAvatar member={m} />
              <span>{m.display_name} já avaliou · avalie para ver a nota</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
