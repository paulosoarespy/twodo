import Link from "next/link";
import { Suspense } from "react";
import { ListSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { ExperienceCard } from "@/components/experiences/experience-card";
import { guard } from "@/lib/redirect-if-needed";
import { countExperiences, listExperiences } from "@/lib/experiences";
import type { ItemStatus } from "@/lib/items";
import { cn } from "@/lib/utils";
import { DecideButton } from "@/components/decide/decide-button";

const LISTS: { key: ItemStatus; label: string }[] = [
  { key: "want", label: "Quero fazer" },
  { key: "done", label: "Feito" },
];

async function Experiences({ searchParams }: PageProps<"/experiencias">) {
  const list: ItemStatus = (await searchParams).lista === "done" ? "done" : "want";
  // Sessão e dados em paralelo: o RLS já limita os dados; o guard só decide o redirecionamento.
  const [, items, counts] = await Promise.all([guard("/experiencias"), listExperiences(list), countExperiences()]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="font-serif text-4xl italic">Experiências</h1>
        <Link href="/experiencias/nova" className={buttonVariants({ size: "sm" })}>
          Nova experiência
        </Link>
      </header>

      {list === "want" && (
        <div className="flex gap-2">
          <DecideButton kind="experience" items={items.map((i) => ({ id: i.id, title: i.title, image_url: i.image_url }))} />
          <Link href="/match?tipo=experience" className={buttonVariants({ size: "sm", variant: "outline" })}>
            Match
          </Link>
        </div>
      )}

      <nav aria-label="Listas" className="flex gap-1 text-sm">
        {LISTS.map((l) => (
          <Link
            key={l.key}
            href={`/experiencias?lista=${l.key}`}
            aria-current={l.key === list ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-full px-3 py-2 font-semibold",
              l.key === list ? "bg-primary text-primary-foreground" : "bg-neutro-100 text-neutro-900",
            )}
          >
            {l.label} ({counts[l.key]})
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-muted-foreground">
          <p>Nenhuma experiência ainda.</p>
          <Link href="/experiencias/nova" className={buttonVariants()}>
            Nova experiência
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((e) => (
            <ExperienceCard key={e.id} experience={e} />
          ))}
        </ul>
      )}
    </main>
  );
}

export default function ExperiencesPage(props: PageProps<"/experiencias">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <Experiences {...props} />
    </Suspense>
  );
}
