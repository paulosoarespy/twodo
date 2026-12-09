import Link from "next/link";
import { Heart, Shuffle } from "lucide-react";
import { Suspense } from "react";
import { DecideButton } from "@/components/decide/decide-button";
import { EmptyState } from "@/components/kit/empty-state";
import { ListGroup, ListRow } from "@/components/kit/list-group";
import { CardGrid, ListScreen, TabBody } from "@/components/kit/list-screen";
import { PosterCard } from "@/components/kit/poster-card";
import { PosterRow } from "@/components/kit/poster-row";
import { ViewToggle } from "@/components/kit/view-toggle";
import { SearchableList } from "@/components/kit/searchable-list";
import { SegmentedNav } from "@/components/kit/segmented-nav";
import { Shelf } from "@/components/kit/shelf";
import { ListSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { toShape } from "@/lib/avatar-shapes";
import { formatRating } from "@/lib/format";
import { listMovies, movieMeta, parseMovieList, parseMovieView, type MovieListItem } from "@/lib/movies";
import { guard } from "@/lib/redirect-if-needed";

const TABS = [
  { key: "want", label: "Quero ver" },
  { key: "done", label: "Já vimos" },
  { key: "favorite", label: "Favoritos" },
] as const;

const sub = (m: MovieListItem) => [movieMeta(m).genres[0], movieMeta(m).year].filter(Boolean).join(" · ") || null;
const byScore = (list: MovieListItem[]) =>
  list.filter((m) => m.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
const poster = (m: MovieListItem, extra: Partial<Parameters<typeof PosterCard>[0]> = {}) => (
  <PosterCard key={m.id} href={`/filmes/${m.id}`} title={m.title} meta={sub(m)} imageUrl={m.image_url} favorite={m.favorite} {...extra} />
);
const gridPoster = (m: MovieListItem) => <li key={m.id}>{poster(m, { className: "aspect-[2/3] h-auto w-full" })}</li>;
const row = (m: MovieListItem) => (
  <PosterRow
    key={m.id}
    href={`/filmes/${m.id}`}
    title={m.title}
    meta={sub(m)}
    imageUrl={m.image_url}
    score={m.score != null ? `nota ${formatRating(m.score)}` : null}
    favorite={m.favorite}
  />
);

async function Movies({ searchParams }: PageProps<"/filmes">) {
  const sp = await searchParams;
  const list = parseMovieList(sp.lista);
  const view = parseMovieView(sp.ver);
  const suffix = view === "list" ? "&ver=lista" : "";
  const [{ members, userId, profile }, want, done] = await Promise.all([guard("/filmes"), listMovies("want"), listMovies("done")]);
  const hasPartner = members.some((m) => m.id !== userId);
  const all = [...want, ...done];
  const favorites = all.filter((m) => m.favorite);
  const shape = toShape(profile?.shape);
  const add = (
    <Link href="/filmes/novo" className={buttonVariants()}>
      Adicionar filme
    </Link>
  );

  let body;
  if (all.length === 0) {
    body = <EmptyState shape={shape} title="Ainda nenhum filme por aqui" text="Bora escolher um para assistirem juntos?" action={add} />;
  } else if (list === "want") {
    const watched = [...done].sort((a, b) => (b.last_watch ?? "").localeCompare(a.last_watch ?? ""));
    body = (
      <TabBody>
        {want.length > 0 ? (
          <div className="flex flex-col gap-3 px-5">
            <DecideButton
              kind="movie"
              items={want.map((m) => ({ id: m.id, title: m.title, image_url: m.image_url, subtitle: sub(m) }))}
              className="flex min-h-40 flex-col justify-end gap-1 rounded-hero bg-primary p-5 text-left text-white shadow-lifted"
            >
              <Shuffle className="mb-auto size-7" aria-hidden="true" />
              <span className="text-meta text-white/80">Sorteado pra hoje</span>
              <span className="text-title-2">Deixa que a gente escolhe</span>
              <span className="text-small text-white/80">Um dos {want.length} da fila de vocês</span>
            </DecideButton>
            {hasPartner && (
              <ListGroup>
                <ListRow href="/match?tipo=movie" title="Match · escolham juntos" icon={Heart} />
              </ListGroup>
            )}
          </div>
        ) : (
          <EmptyState shape={shape} title="Fila vazia" text="Adicionem um filme que querem ver." action={add} />
        )}
        {view === "list" ? (
          want.length > 0 && <ListGroup>{want.map(row)}</ListGroup>
        ) : (
          <>
            <Shelf title="Quero ver" href="/filmes?lista=want&ver=lista">{want.map((m) => poster(m))}</Shelf>
            <Shelf title="Top do casal" href="/filmes?lista=done&ver=lista">
              {byScore(done).map((m, i) => poster(m, { rank: i + 1, meta: `nota ${formatRating(m.score ?? 0)}` }))}
            </Shelf>
            <Shelf title="Vimos juntos" href="/filmes?lista=done&ver=lista">{watched.map((m) => poster(m))}</Shelf>
          </>
        )}
      </TabBody>
    );
  } else {
    const items = list === "done" ? done : favorites;
    body =
      items.length === 0 ? (
        <TabBody>
          <EmptyState
            shape={shape}
            title={list === "done" ? "Nenhum filme visto ainda" : "Nenhum favorito ainda"}
            text={list === "done" ? "Quando assistirem, marquem aqui." : "Toquem no coração de um filme que amaram."}
          />
        </TabBody>
      ) : view === "list" ? (
        <TabBody>
          <ListGroup>{items.map(row)}</ListGroup>
        </TabBody>
      ) : (
        <TabBody>
          {list === "done" && <Shelf title="Querem rever">{done.filter((m) => m.rewatch).map((m) => poster(m))}</Shelf>}
          <CardGrid>{items.map(gridPoster)}</CardGrid>
        </TabBody>
      );
  }

  return (
    <ListScreen title="Filmes" addHref="/filmes/novo" addLabel="Adicionar filme">
      <SearchableList
        items={all.map((m) => ({ id: m.id, title: m.title, node: poster(m, { className: "aspect-[2/3] h-auto w-full" }) }))}
        placeholder="Buscar filme"
        layout="grid"
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-2 px-5">
            <div className="min-w-0 flex-1">
              <SegmentedNav
                label="Listas"
                items={TABS.map((t) => ({ href: `/filmes?lista=${t.key}${suffix}`, label: t.label, current: t.key === list }))}
              />
            </div>
            <ViewToggle view={view} listHref={`/filmes?lista=${list}&ver=lista`} shelvesHref={`/filmes?lista=${list}`} />
          </div>
          {body}
        </div>
      </SearchableList>
    </ListScreen>
  );
}

export default function MoviesPage(props: PageProps<"/filmes">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Movies {...props} />
    </Suspense>
  );
}
