import Link from "next/link";
import { Suspense } from "react";
import { RankingList } from "@/components/restaurants/ranking-list";
import { listRanked } from "@/lib/items";
import { guard } from "@/lib/redirect-if-needed";

async function Ranking({ searchParams }: PageProps<"/restaurantes/ranking">) {
  await guard("/restaurantes/ranking");
  const { tag } = await searchParams;
  const items = await listRanked(typeof tag === "string" ? tag : undefined);
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/restaurantes?aba=fomos" className="text-sm text-muted-foreground">
        ← Restaurantes
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Ranking</h1>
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
