import { Avatar } from "@/components/brand/avatar";
import { formatRating } from "@/lib/format";
import type { RatingView } from "@/lib/items";
import type { Member } from "@/lib/members";
import { formatScore, memberScore, spaceScore } from "@/lib/ratings";
import { authorColor } from "@/lib/theme";

type Props = {
  ratings: RatingView[];
  pendingAuthors: Member[];
  visitCount: number;
  googleRating: number | null | undefined;
  memberCount: number;
};

const colorOf = (m: Member) => authorColor(m.color);

function AuthorAvatar({ member }: { member: Member }) {
  return (
    <span data-testid="author-avatar" className="shrink-0">
      <Avatar shape={member.shape} color={colorOf(member)} size={20} />
    </span>
  );
}

export function RatingSummary({ ratings, pendingAuthors, visitCount, googleRating, memberCount }: Props) {
  const score = pendingAuthors.length > 0 ? null : spaceScore(ratings, visitCount);
  const rated = ratings.length + pendingAuthors.length;
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-card p-4">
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
          {rated} de {Math.max(memberCount, 1)} avaliaram
        </p>
      </div>
      {rated > 0 && (
        <ul className="flex flex-col gap-2 text-sm">
          {ratings.map((r) => {
            const s = memberScore(r.criteria, visitCount);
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
