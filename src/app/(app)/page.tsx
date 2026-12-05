import { headers } from "next/headers";
import { Suspense } from "react";
import { InviteCard } from "@/components/space/invite-card";
import { signOut } from "@/actions/auth";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { guard } from "@/lib/redirect-if-needed";

async function Home() {
  const { profile, members, userId, space } = await guard("/");
  const partner = members.find((m) => m.id !== userId);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <Logo colors={[profile?.color, partner?.color]} />
      <h1 className="text-2xl font-semibold tracking-tight">
        Olá, {profile?.icon} {profile?.display_name}
      </h1>
      {space && !partner && (
        <InviteCard url={`${origin}/convite/${space.invite_code}`} code={space.invite_code} />
      )}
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
    <Suspense>
      <Home />
    </Suspense>
  );
}
