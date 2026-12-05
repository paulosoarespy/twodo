import Link from "next/link";
import { Suspense } from "react";
import { RankingList } from "@/components/restaurants/ranking-list";
import { listRanked, spaceTags } from "@/lib/items";
import { TagFilter } from "@/components/restaurants/tag-filter";
import { guard } from "@/lib/redirect-if-needed";

async function Ranking({ searchParams }: PageProps<"/restaurantes/ranking">) {
  await guard("/restaurantes/ranking");
  const { tag } = await searchParams;
  const active = typeof tag === "string" ? tag : undefined;
  const [items, tags] = await Promise.all([listRanked(active), spaceTags()]);
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/restaurantes?aba=fomos" className="text-sm text-muted-foreground">
        ← Restaurantes
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Ranking</h1>
      <TagFilter tags={tags} active={active} basePath="/restaurantes/ranking" />
      <RankingList items={items} />
    </main>
  );
}

export default function RankingPage(props: PageProps<"/restaurantes/ranking">) {
  return (
    <Suspense>
      <Ranking {...props} />
    </Suspense>
  );
}
