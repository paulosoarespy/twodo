import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { HomeSkeleton } from "@/components/page-skeletons";
import { InviteCard } from "@/components/space/invite-card";
import { signOut } from "@/actions/auth";
import { PairMark } from "@/components/brand/pair-mark";
import { authorColor } from "@/lib/theme";
import { toShape } from "@/lib/avatar-shapes";
import { Button, buttonVariants } from "@/components/ui/button";
import { guard } from "@/lib/redirect-if-needed";
import { MovieRecommendation } from "@/components/movies/movie-recommendation";
import { RecentTimeline } from "@/components/timeline/recent-timeline";

async function Home() {
  const { profile, members, userId, space } = await guard("/");
  const partner = members.find((m) => m.id !== userId);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <Link href="/perfil" aria-label="Editar perfil">
        <PairMark
          size={96}
        a={profile ? { shape: toShape(profile.shape), color: authorColor(profile.color) } : undefined}
          b={partner ? { shape: partner.shape, color: authorColor(partner.color) } : undefined}
        />
      </Link>
      <h1 className="text-title-1">Olá, {profile?.display_name}</h1>
      {space && !partner && (
        <InviteCard url={`${origin}/convite/${space.invite_code}`} code={space.invite_code} />
      )}
      <Suspense fallback={null}>
        <MovieRecommendation />
      </Suspense>
      <Suspense fallback={null}>
        <RecentTimeline />
      </Suspense>
      <div className="flex gap-2">
        {/* Provisório: a 12b troca pelos atalhos de frente. */}
        <Link href="/viagens" className={buttonVariants({ variant: "secondary" })}>
          Viagens
        </Link>
        {partner && (
          <Link href="/match" className={buttonVariants({ variant: "outline" })}>
            Modo match
          </Link>
        )}
      </div>
      <form action={signOut}>
        <Button type="submit" variant="outline">
          Sair
        </Button>
      </form>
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
