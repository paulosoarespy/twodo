import Link from "next/link";
import { Heart, Trophy, UtensilsCrossed } from "lucide-react";
import { Suspense } from "react";
import { DecideButton } from "@/components/decide/decide-button";
import { EmptyState } from "@/components/kit/empty-state";
import { ListGroup, ListRow } from "@/components/kit/list-group";
import { CardGrid, ListScreen, TabBody } from "@/components/kit/list-screen";
import { PlaceCard } from "@/components/kit/place-card";
import { SearchableList } from "@/components/kit/searchable-list";
import { SegmentedNav } from "@/components/kit/segmented-nav";
import { Shelf } from "@/components/kit/shelf";
import { WideCard } from "@/components/kit/wide-card";
import { ListSkeleton } from "@/components/page-skeletons";
import { TagFilter } from "@/components/restaurants/tag-filter";
import { buttonVariants } from "@/components/ui/button";
import { toShape } from "@/lib/avatar-shapes";
import { formatDate } from "@/lib/format";
import { listRanked, listRestaurants, meta, spaceTags, type Item } from "@/lib/items";
import { guard } from "@/lib/redirect-if-needed";

type Tab = "want" | "done" | "favorite";
const TABS: { key: Tab; label: string }[] = [
  { key: "want", label: "Quero ir" },
  { key: "done", label: "Já fomos" },
  { key: "favorite", label: "Favoritos" },
];
/** `?lista=` novo; `?aba=quero|fomos` antigo continua valendo. */
function parseTab(lista: unknown, aba: unknown): Tab {
  if (lista === "done" || lista === "favorite") return lista;
  if (aba === "fomos") return "done";
  return "want";
}

const place = (i: Item, className?: string) => (
  <PlaceCard
    key={i.id}
    href={`/restaurantes/${i.id}`}
    title={i.title}
    meta={meta(i).category ?? meta(i).address ?? null}
    imageUrl={i.image_url}
    kind="restaurant"
    className={className}
  />
);

async function Restaurants({ searchParams }: PageProps<"/restaurantes">) {
  const sp = await searchParams;
  const tab = parseTab(sp.lista, sp.aba);
  const tag = typeof sp.tag === "string" ? sp.tag : undefined;
  const [{ members, userId, profile }, want, done, ranked, tags] = await Promise.all([
    guard("/restaurantes"),
    listRestaurants("want", tag),
    listRestaurants("done", tag),
    listRanked(tag),
    spaceTags(),
  ]);
  const hasPartner = members.some((m) => m.id !== userId);
  const all = [...want, ...done];
  const shape = toShape(profile?.shape);
  const tagQuery = tag ? `&tag=${encodeURIComponent(tag)}` : "";
  const add = (
    <Link href="/restaurantes/novo" className={buttonVariants()}>
      Adicionar restaurante
    </Link>
  );

  let body;
  if (all.length === 0) {
    body = <EmptyState shape={shape} title="Nenhum restaurante ainda" text="Guardem aqui o próximo lugar que querem conhecer." action={add} />;
  } else if (tab === "want") {
    const last = [...done].sort((a, b) => (b.last_visit ?? "").localeCompare(a.last_visit ?? ""))[0];
    body = (
      <TabBody>
        {want.length > 0 && (
          <div className="flex flex-wrap gap-2 px-5">
            <DecideButton kind="restaurant" items={want.map((i) => ({ id: i.id, title: i.title, image_url: i.image_url }))} />
            {hasPartner && (
              <Link href="/match?tipo=restaurant" className={buttonVariants({ size: "sm", variant: "secondary" })}>
                <Heart aria-hidden="true" />
                Match
              </Link>
            )}
          </div>
        )}
        {want.length === 0 && <EmptyState shape={shape} title="Nada na fila" text="Adicionem um lugar que querem ir." action={add} />}
        <Shelf title="Quero ir">{want.map((i) => place(i))}</Shelf>
        {last && (
          <section className="flex flex-col gap-3">
            <h2 className="text-title-3 px-5">Última visita</h2>
            <WideCard
              href={`/restaurantes/${last.id}`}
              title={last.title}
              meta={last.last_visit ? formatDate(last.last_visit) : null}
              imageUrl={last.image_url}
              fallback={
                <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-restaurantes-suave text-cat-restaurantes">
                  <UtensilsCrossed className="size-16" />
                </div>
              }
            />
          </section>
        )}
        <Shelf title="Já fomos e amamos" href="/restaurantes/ranking">{ranked.filter((r) => r.score >= 4.5).map((r) => place(r))}</Shelf>
      </TabBody>
    );
  } else {
    const items = tab === "done" ? done : all.filter((i) => i.favorite);
    body = (
      <TabBody>
        {items.length === 0 ? (
          <EmptyState
            shape={shape}
            title={tab === "done" ? "Nenhuma visita ainda" : "Nenhum favorito ainda"}
            text={tab === "done" ? "Depois de ir, registrem a visita." : "Toquem no coração de um lugar que amaram."}
          />
        ) : (
          <CardGrid>{items.map((i) => <li key={i.id}>{place(i, "w-full")}</li>)}</CardGrid>
        )}
      </TabBody>
    );
  }

  return (
    <ListScreen title="Restaurantes" addHref="/restaurantes/novo" addLabel="Adicionar restaurante">
      <SearchableList
        items={all.map((i) => ({ id: i.id, title: i.title, node: place(i, "w-full") }))}
        placeholder="Buscar restaurante"
        layout="grid"
      >
        <div className="flex flex-col gap-5">
          <div className="px-5">
            <SegmentedNav
              label="Listas"
              items={TABS.map((t) => ({ href: `/restaurantes?lista=${t.key}${tagQuery}`, label: t.label, current: t.key === tab }))}
            />
          </div>
          {tags.length > 0 && (
            <div className="px-5">
              <TagFilter tags={tags} active={tag} basePath="/restaurantes" params={{ lista: tab }} />
            </div>
          )}
          {body}
          <ListGroup>
            <ListRow href={`/restaurantes/ranking${tag ? `?tag=${encodeURIComponent(tag)}` : ""}`} title="Ranking" icon={Trophy} />
          </ListGroup>
        </div>
      </SearchableList>
    </ListScreen>
  );
}

export default function RestaurantsPage(props: PageProps<"/restaurantes">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Restaurants {...props} />
    </Suspense>
  );
}
