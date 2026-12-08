import Link from "next/link";
import { Heart, Sparkles } from "lucide-react";
import { Suspense } from "react";
import { DecideButton } from "@/components/decide/decide-button";
import { EmptyState } from "@/components/kit/empty-state";
import { CardGrid, ListScreen, TabBody } from "@/components/kit/list-screen";
import { PlaceCard } from "@/components/kit/place-card";
import { SearchableList } from "@/components/kit/searchable-list";
import { SegmentedNav } from "@/components/kit/segmented-nav";
import { Shelf } from "@/components/kit/shelf";
import { WideCard } from "@/components/kit/wide-card";
import { ListSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { toShape } from "@/lib/avatar-shapes";
import { listExperiences, type ExperienceListItem } from "@/lib/experiences";
import { formatDate } from "@/lib/format";
import { guard } from "@/lib/redirect-if-needed";

type Tab = "want" | "done" | "favorite";
const TABS: { key: Tab; label: string }[] = [
  { key: "want", label: "Quero fazer" },
  { key: "done", label: "Já fizemos" },
  { key: "favorite", label: "Favoritos" },
];

const placeOf = (e: ExperienceListItem) => ((e.metadata ?? {}) as { place?: string | null }).place ?? null;
const card = (e: ExperienceListItem, className?: string) => (
  <PlaceCard key={e.id} href={`/experiencias/${e.id}`} title={e.title} meta={placeOf(e)} imageUrl={e.image_url} kind="experience" className={className} />
);

async function Experiences({ searchParams }: PageProps<"/experiencias">) {
  const lista = (await searchParams).lista;
  const tab: Tab = lista === "done" || lista === "favorite" ? lista : "want";
  const [{ members, userId, profile }, want, done] = await Promise.all([
    guard("/experiencias"),
    listExperiences("want"),
    listExperiences("done"),
  ]);
  const hasPartner = members.some((m) => m.id !== userId);
  const all = [...want, ...done];
  const shape = toShape(profile?.shape);
  const add = (
    <Link href="/experiencias/nova" className={buttonVariants()}>
      Nova experiência
    </Link>
  );

  let body;
  if (all.length === 0) {
    body = <EmptyState shape={shape} title="Nenhuma experiência ainda" text="Um show, uma trilha, um passeio: guardem aqui." action={add} />;
  } else if (tab === "want") {
    const last = [...done].sort((a, b) => (b.last_done ?? "").localeCompare(a.last_done ?? ""))[0];
    body = (
      <TabBody>
        {want.length > 0 ? (
          <div className="flex flex-wrap gap-2 px-5">
            <DecideButton kind="experience" items={want.map((i) => ({ id: i.id, title: i.title, image_url: i.image_url }))} />
            {hasPartner && (
              <Link href="/match?tipo=experience" className={buttonVariants({ size: "sm", variant: "secondary" })}>
                <Heart aria-hidden="true" />
                Match
              </Link>
            )}
          </div>
        ) : (
          <EmptyState shape={shape} title="Nada na fila" text="Adicionem algo que querem fazer juntos." action={add} />
        )}
        <Shelf title="Na fila de vocês">{want.map((e) => card(e))}</Shelf>
        {last && (
          <section className="flex flex-col gap-3">
            <h2 className="text-title-3 px-5">Já fizemos</h2>
            <WideCard
              href={`/experiencias/${last.id}`}
              title={last.title}
              meta={last.last_done ? formatDate(last.last_done) : placeOf(last)}
              imageUrl={last.image_url}
              fallback={
                <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-experiencias-suave text-cat-experiencias">
                  <Sparkles className="size-16" />
                </div>
              }
            />
          </section>
        )}
      </TabBody>
    );
  } else {
    const items = tab === "done" ? done : all.filter((e) => e.favorite);
    body = (
      <TabBody>
        {items.length === 0 ? (
          <EmptyState
            shape={shape}
            title={tab === "done" ? "Nada feito ainda" : "Nenhum favorito ainda"}
            text={tab === "done" ? "Quando fizerem, marquem aqui." : "Toquem no coração de algo que amaram."}
          />
        ) : (
          <CardGrid>{items.map((e) => <li key={e.id}>{card(e, "w-full")}</li>)}</CardGrid>
        )}
      </TabBody>
    );
  }

  return (
    <ListScreen title="Experiências" addHref="/experiencias/nova" addLabel="Nova experiência">
      <SearchableList items={all.map((e) => ({ id: e.id, title: e.title, node: card(e, "w-full") }))} placeholder="Buscar experiência" layout="grid">
        <div className="flex flex-col gap-5">
          <div className="px-5">
            <SegmentedNav label="Listas" items={TABS.map((t) => ({ href: `/experiencias?lista=${t.key}`, label: t.label, current: t.key === tab }))} />
          </div>
          {body}
        </div>
      </SearchableList>
    </ListScreen>
  );
}

export default function ExperiencesPage(props: PageProps<"/experiencias">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Experiences {...props} />
    </Suspense>
  );
}
