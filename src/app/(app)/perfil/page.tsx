import { Suspense } from "react";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { toShape } from "@/lib/avatar-shapes";
import { guard } from "@/lib/redirect-if-needed";

async function Profile() {
  const { profile } = await guard("/perfil");
  return (
    <OnboardingForm
      next="/"
      mode="profile"
      initial={{
        display_name: profile?.display_name ?? null,
        shape: toShape(profile?.shape),
        color: profile?.color ?? null,
      }}
    />
  );
}

export default function ProfilePage() {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <h1 className="font-serif text-4xl italic">Seu perfil</h1>
      <Suspense>
        <Profile />
      </Suspense>
    </main>
  );
}
