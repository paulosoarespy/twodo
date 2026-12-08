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
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <h1 className="text-title-1">Quem é você?</h1>
      <Suspense>
        <Onboarding {...props} />
      </Suspense>
    </main>
  );
}
