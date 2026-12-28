import { Avatar } from "@/components/brand/avatar";
import type { Member } from "@/lib/members";
import { filmBreakdown, scoreOf, type Criteria, type MovieCriteria } from "@/lib/ratings";
import { memberColor } from "@/lib/members";

const fmt = (n: number) => n.toFixed(1).replace(".", ",");

/**
 * Nota do casal: média grande e uma linha por autor, na cor dele.
 * Recebe só o que o servidor libera (nota às cegas continua valendo).
 */
export function CoupleScore({
  average,
  ratings,
  waitingFor = [],
}: {
  average: number | null;
  ratings: { author: Member; score: number; note?: string | null }[];
  waitingFor?: Member[];
}) {
  if (ratings.length === 0) return null;
  const waiting = waitingFor.map((m) => m.display_name).join(" e ");
  return (
    <section className="mx-5 flex flex-col gap-4 rounded-card bg-card p-5 shadow-soft">
      <div className="flex items-end gap-3">
        <p className="text-[44px] leading-none font-bold tracking-tight">{fmt(average ?? ratings[0].score)}</p>
        <p className="flex flex-col pb-1">
          <span className="text-body-strong">Nota do casal</span>
          <span className="text-meta text-muted-foreground">
            {waiting ? `esperando a nota de ${waiting}` : "média das duas notas"}
          </span>
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {ratings.map((r) => {
          const color = memberColor(r.author);
          return (
            <li key={r.author.id} className="flex items-start gap-3">
              <Avatar shape={r.author.shape} color={color} size={28} />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-body-strong flex gap-1">
                  <span style={{ color }}>{r.author.display_name}</span>
                  <span style={{ color }}>· {fmt(r.score)}</span>
                </p>
                {r.note && <p className="text-small text-muted-foreground">{r.note}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type RatingLike = { author: Member; criteria: Criteria | MovieCriteria };

/** Monta as props do `CoupleScore` a partir das notas liberadas e de quem ainda falta. */
export function coupleScoreProps(ratings: RatingLike[], pendingAuthors: Member[], members: Member[], visitCount: number) {
  const rows = ratings.map((r) => ({ author: r.author, score: scoreOf(r.criteria, visitCount), note: filmBreakdown(r.criteria) }));
  const rated = new Set(ratings.map((r) => r.author.id));
  const waitingFor = [...pendingAuthors, ...members.filter((m) => !rated.has(m.id) && !pendingAuthors.some((p) => p.id === m.id))];
  const average = waitingFor.length === 0 && rows.length > 0 ? rows.reduce((a, r) => a + r.score, 0) / rows.length : null;
  return { average, ratings: rows, waitingFor };
}
