import { connection } from "next/server";
import { Plane } from "lucide-react";
import { Suspense } from "react";
import { MovieRecommendation } from "@/components/movies/movie-recommendation";
import { HomeSkeleton } from "@/components/page-skeletons";
import { InviteCard } from "@/components/space/invite-card";
import { PairCelebration } from "@/components/space/pair-celebration";
import { HomeHero } from "@/components/home/home-hero";
import { UnseenMatchesSlot } from "@/components/match/unseen-matches-slot";
import { MatchDecide } from "@/components/home/match-decide";
import { Shortcuts } from "@/components/home/shortcuts";
import { ListGroup, ListRow } from "@/components/kit/list-group";
import { PosterCard } from "@/components/kit/poster-card";
import { SectionTitle } from "@/components/kit/section-title";
import { Shelf } from "@/components/kit/shelf";
import { WideCard } from "@/components/kit/wide-card";
import { toShape } from "@/lib/avatar-shapes";
import { countExperiences } from "@/lib/experiences";
import { formatDate, formatRating, todayISO } from "@/lib/format";
import { countRestaurants } from "@/lib/items";
import { kindPath } from "@/lib/kind-path";
import { listMovies, movieMeta, type MovieListItem } from "@/lib/movies";
import { guard } from "@/lib/redirect-if-needed";
import { authorColor } from "@/lib/theme";
import { getTimeline, type TimelineEvent } from "@/lib/timeline";
import { listTrips } from "@/lib/trips";

const movieSub = (m: MovieListItem) => {
  const meta = movieMeta(m);
  return [meta.genres[0], meta.year].filter(Boolean).join(" · ") || null;
};

function eventCard(e: TimelineEvent) {
  if (e.type === "trip") return { href: `/viagens/${e.id}`, title: e.destination, meta: `Viagem · ${formatDate(e.date)}`, image: null };
  return {
    href: `${kindPath(e.kind)}/${e.item.id}`,
    title: e.item.title,
    meta: `${e.author.display_name} · ${formatDate(e.date)}`,
    image: e.photo_url ?? e.item.image_url,
  };
}

const TRIP_FALLBACK = (
  <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-cat-viagens-suave text-cat-viagens">
    <Plane className="size-20" />
  </div>
);

async function Home() {
  // "Hoje" muda a cada dia: a Home é sempre dinâmica.
  await connection();
  const today = todayISO();
  const [{ profile, members, userId, space }, trips, restaurantCounts, experienceCounts, want, done, { events }] =
    await Promise.all([
      guard("/"),
      listTrips(today),
      countRestaurants(),
      countExperiences(),
      listMovies("want"),
      listMovies("done"),
      getTimeline(null, 3),
    ]);
  const partner = members.find((m) => m.id !== userId);

  const pair = {
    a: { shape: toShape(profile?.shape), color: authorColor(profile?.color) },
    b: partner ? { shape: partner.shape, color: authorColor(partner.color) } : undefined,
  };
  const nextTrip = trips.find((t) => t.phase === "ongoing" || t.phase === "planned") ?? null;
  const top = done.filter((m) => m.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 5);
  const [first, ...rest] = events.map(eventCard);

  return (
    <main className="flex flex-1 flex-col gap-9 pb-4">
      {space && profile && (
        <PairCelebration
          spaceId={space.id}
          me={{ shape: toShape(profile.shape), color: profile.color, display_name: profile.display_name ?? "" }}
          partner={partner ? { shape: partner.shape, color: partner.color, display_name: partner.display_name ?? "Seu par" } : null}
        />
      )}
      {partner && (
        // "Deu match!" de quem não estava no celular quando o outro deu o último like.
        <Suspense fallback={null}>
          <UnseenMatchesSlot />
        </Suspense>
      )}
      <HomeHero trip={nextTrip} pair={pair} today={today} />
      {space && !partner && (
        <div className="px-5">
          <InviteCard me={pair.a} />
        </div>
      )}
      <Shortcuts
        counts={{
          movie: want.length,
          restaurant: restaurantCounts.want,
          experience: experienceCounts.want,
          trip: trips.filter((t) => t.phase === "planned").length,
        }}
      />
      <MatchDecide
        hasPartner={Boolean(partner)}
        decideItems={want.map((m) => ({ id: m.id, title: m.title, image_url: m.image_url, subtitle: movieSub(m) }))}
      />
      <Shelf title="Na fila de vocês" href="/filmes">
        {want.map((m) => (
          <PosterCard key={m.id} href={`/filmes/${m.id}`} title={m.title} meta={movieSub(m)} imageUrl={m.image_url} favorite={m.favorite} />
        ))}
      </Shelf>
      <Shelf title="Top do casal" href="/filmes?lista=done">
        {top.map((m, i) => (
          <PosterCard
            key={m.id}
            href={`/filmes/${m.id}`}
            title={m.title}
            meta={`nota ${formatRating(m.score ?? 0)}`}
            imageUrl={m.image_url}
            rank={i + 1}
          />
        ))}
      </Shelf>
      {/* Recomendação ao abrir o app (briefing): fica, mesmo fora do Figma da Home. */}
      <Suspense fallback={null}>
        <div className="px-5 empty:hidden">
          <MovieRecommendation />
        </div>
      </Suspense>
      {first && (
        <section className="flex flex-col gap-3">
          <SectionTitle title="Últimos momentos" href="/linha-do-tempo" />
          <WideCard href={first.href} title={first.title} meta={first.meta} imageUrl={first.image} fallback={TRIP_FALLBACK} />
          {rest.length > 0 && (
            <ListGroup>
              {rest.map((e) => (
                <ListRow key={e.href + e.meta} href={e.href} title={e.title} value={e.meta.split(" · ").pop()} />
              ))}
            </ListGroup>
          )}
        </section>
      )}
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Home />
    </Suspense>
  );
}
