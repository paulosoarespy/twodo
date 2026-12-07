import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/page-skeletons";
import { RankingPodium } from "@/components/restaurants/ranking-podium";
import { RankingList } from "@/components/restaurants/ranking-list";
import { listRanked, spaceTags } from "@/lib/items";
import { TagFilter } from "@/components/restaurants/tag-filter";
import { guard } from "@/lib/redirect-if-needed";

async function Ranking({ searchParams }: PageProps<"/restaurantes/ranking">) {
  const { tag } = await searchParams;
  const active = typeof tag === "string" ? tag : undefined;
  const [items, tags] = await Promise.all([
    listRanked(active),
    spaceTags(),
    guard("/restaurantes/ranking"),
  ]);
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/restaurantes?aba=fomos" className="text-sm text-muted-foreground">
        ← Restaurantes
      </Link>
      <h1 className="font-serif text-4xl italic">Ranking</h1>
      <TagFilter tags={tags} active={active} basePath="/restaurantes/ranking" />
      <RankingPodium items={items.slice(0, 3)} />
      <RankingList items={items.slice(3)} start={items.length > 0 ? 3 : 0} />
    </main>
  );
}

export default function RankingPage(props: PageProps<"/restaurantes/ranking">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Ranking {...props} />
    </Suspense>
  );
}
