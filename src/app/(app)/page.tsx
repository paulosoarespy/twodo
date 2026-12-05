import { Suspense } from "react";
import { signOut } from "@/actions/auth";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { guard } from "@/lib/redirect-if-needed";

async function Home() {
  const { profile, members, userId } = await guard("/");
  const partner = members.find((m) => m.id !== userId);

  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <Logo colors={[profile?.color, partner?.color]} />
      <h1 className="text-2xl font-semibold tracking-tight">
        Olá, {profile?.icon} {profile?.display_name}
      </h1>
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
