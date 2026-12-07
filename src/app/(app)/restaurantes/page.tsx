import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { guard } from "@/lib/redirect-if-needed";
import { countRestaurants, listRestaurants, spaceTags, type ItemStatus } from "@/lib/items";
import { TagFilter } from "@/components/restaurants/tag-filter";
import { cn } from "@/lib/utils";
import { DecideButton } from "@/components/decide/decide-button";

const TABS: { key: string; status: ItemStatus; label: string }[] = [
  { key: "quero", status: "want", label: "Quero ir" },
  { key: "fomos", status: "done", label: "Já fomos" },
];

async function Restaurants({ searchParams }: PageProps<"/restaurantes">) {
  const { aba, tag: rawTag } = await searchParams;
  const tab = TABS.find((t) => t.key === aba) ?? TABS[0];
  const tag = typeof rawTag === "string" ? rawTag : undefined;
  const [, items, counts, tags] = await Promise.all([
    guard("/restaurantes"),
    listRestaurants(tab.status, tag),
    countRestaurants(),
    spaceTags(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-4xl italic">Restaurantes</h1>
        <div className="flex gap-2">
          <Link href={`/restaurantes/ranking${tag ? `?tag=${encodeURIComponent(tag)}` : ""}`} className={buttonVariants({ size: "sm", variant: "outline" })}>
            Ranking
          </Link>
          <Link href="/restaurantes/novo" className={buttonVariants({ size: "sm" })}>
            Adicionar
          </Link>
        </div>
      </header>

      {tab.status === "want" && (
        <div className="flex gap-2">
          <DecideButton kind="restaurant" items={items.map((i) => ({ id: i.id, title: i.title, image_url: i.image_url }))} />
          <Link href="/match?tipo=restaurant" className={buttonVariants({ size: "sm", variant: "outline" })}>
            Match
          </Link>
        </div>
      )}

      <nav aria-label="Listas" className="grid grid-cols-2 gap-1 text-sm">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/restaurantes?aba=${t.key}${tag ? `&tag=${encodeURIComponent(tag)}` : ""}`}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "rounded-full py-2 text-center font-semibold",
              t === tab ? "bg-primary text-primary-foreground" : "bg-neutro-100 text-neutro-900",
            )}
          >
            {t.label} ({counts[t.status]})
          </Link>
        ))}
      </nav>

      <TagFilter tags={tags} active={tag} basePath="/restaurantes" params={{ aba: tab.key }} />

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-muted-foreground">
          <p>Nenhum restaurante aqui ainda.</p>
          <Link href="/restaurantes/novo" className={buttonVariants()}>
            Adicionar restaurante
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <RestaurantCard key={item.id} item={item} />
          ))}
        </ul>
      )}
    </main>
  );
}

export default function RestaurantsPage(props: PageProps<"/restaurantes">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Restaurants {...props} />
    </Suspense>
  );
}
