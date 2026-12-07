import Link from "next/link";
import { Suspense } from "react";
import { HomeSkeleton } from "@/components/page-skeletons";
import { ExperienceForm } from "@/components/experiences/experience-form";
import { guard } from "@/lib/redirect-if-needed";

async function NewExperience() {
  await guard("/experiencias/nova");
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <Link href="/experiencias" className="text-sm text-muted-foreground">
        ← Experiências
      </Link>
      <h1 className="font-serif text-4xl italic">Nova experiência</h1>
      <ExperienceForm />
    </main>
  );
}

export default function NewExperiencePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <NewExperience />
    </Suspense>
  );
}
