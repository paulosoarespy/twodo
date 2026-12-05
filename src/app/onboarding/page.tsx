import { Suspense } from "react";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { guard } from "@/lib/redirect-if-needed";
import { safeNext } from "@/lib/routing";

async function Onboarding({ searchParams }: PageProps<"/onboarding">) {
  await guard("/onboarding");
  const { next } = await searchParams;
  return <OnboardingForm next={safeNext(typeof next === "string" ? next : null)} />;
}

export default function OnboardingPage(props: PageProps<"/onboarding">) {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Como você quer aparecer?</h1>
      <Suspense>
        <Onboarding {...props} />
      </Suspense>
    </main>
  );
}
