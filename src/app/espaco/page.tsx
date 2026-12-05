import { Suspense } from "react";
import { CreateSpaceForm, JoinSpaceForm } from "@/components/space/space-forms";
import { guard } from "@/lib/redirect-if-needed";

async function Space() {
  await guard("/espaco");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <CreateSpaceForm />
      <JoinSpaceForm />
    </div>
  );
}

export default function SpacePage() {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Seu espaço a dois</h1>
      <Suspense>
        <Space />
      </Suspense>
    </main>
  );
}
