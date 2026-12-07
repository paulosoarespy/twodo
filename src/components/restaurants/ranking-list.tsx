import Link from "next/link";
import { meta, type RankedItem } from "@/lib/items";
import { PlacePlaceholder } from "@/components/restaurants/place-placeholder";
import { googleDiff, groupByTier, TIER_LABEL } from "@/lib/ranking";
import { formatScore } from "@/lib/ratings";

export function RankingList({ items, start = 0 }: { items: RankedItem[]; start?: number }) {
  if (items.length === 0) {
    if (start > 0) return null;
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Avalie um restaurante para ele aparecer no ranking
      </p>
    );
  }
  const groups = groupByTier(items);
  const offsets = groups.map((_, g) =>
    groups.slice(0, g).reduce((n, prev) => n + prev.items.length, 0),
  );
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group, g) => (
        <section key={group.tier} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {TIER_LABEL[group.tier]}
          </h2>
          <ol className="flex flex-col gap-2">
            {group.items.map((item, i) => {
              const position = start + offsets[g] + i + 1;
              const diff = googleDiff(item.score, meta(item).google_rating);
              return (
                <li key={item.id}>
                  <Link
                    href={`/restaurantes/${item.id}`}
                    className="flex items-center gap-3 rounded-xl bg-card p-4"
                  >
                    <span data-testid="ranking-position" className="w-6 text-center text-sm text-muted-foreground">
                      {position}
                    </span>
                    {item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image_url} alt="" className="size-12 rounded-md object-cover" />
                    ) : (
                      <PlacePlaceholder className="size-12" />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{item.title}</span>
                      {diff && <span className="text-xs text-muted-foreground">{diff}</span>}
                    </div>
                    <span className="text-lg font-semibold">{formatScore(item.score)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
