import Link from "next/link";
import { Suspense } from "react";
import { TimelineEventCard } from "@/components/timeline/timeline-event";
import { TimelineSkeleton } from "@/components/page-skeletons";
import { buttonVariants } from "@/components/ui/button";
import { guard } from "@/lib/redirect-if-needed";
import { getTimeline } from "@/lib/timeline";
import { decodeCursor, encodeCursor, groupByMonth } from "@/lib/timeline-rules";

async function Timeline({ searchParams }: PageProps<"/linha-do-tempo">) {
  const antes = (await searchParams).antes;
  const cursor = decodeCursor(typeof antes === "string" ? antes : undefined);
  const [, { events, next }] = await Promise.all([guard("/linha-do-tempo"), getTimeline(cursor)]);
  const groups = groupByMonth(events);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <h1 className="font-serif text-4xl italic">Linha do tempo</h1>
      {groups.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          Nada por aqui ainda. Registrem uma visita, um filme ou uma experiência.
        </p>
      ) : (
        groups.map((g) => (
          <section key={g.month} className="flex flex-col gap-3">
            <h2 className="sticky top-0 z-[1] bg-background py-2 text-sm font-semibold capitalize text-muted-foreground">
              {g.label}
            </h2>
            <ul className="flex flex-col gap-3">
              {g.events.map((e) => (
                <li key={`${e.type}-${e.id}`}>
                  <TimelineEventCard event={e} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      {next && (
        <Link
          href={`/linha-do-tempo?antes=${encodeCursor(next)}`}
          className={buttonVariants({ variant: "outline", className: "self-center" })}
        >
          Mais antigos
        </Link>
      )}
    </main>
  );
}

export default function TimelinePage(props: PageProps<"/linha-do-tempo">) {
  return (
    <Suspense fallback={<TimelineSkeleton />}>
      <Timeline {...props} />
    </Suspense>
  );
}
