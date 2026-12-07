import Link from "next/link";
import { TimelineEventCard } from "@/components/timeline/timeline-event";
import { getTimeline } from "@/lib/timeline";

/** Card "Linha do tempo" da home: os 3 eventos mais recentes; some se não houver nenhum. */
export async function RecentTimeline() {
  const { events } = await getTimeline(null, 3);
  if (events.length === 0) return null;
  return (
    <section className="flex w-full max-w-md flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="font-serif text-2xl italic">Linha do tempo</h2>
        <Link href="/linha-do-tempo" className="text-sm font-semibold text-primary-strong hover:underline">
          Ver tudo
        </Link>
      </div>
      <ul className="flex flex-col gap-2">
        {events.map((e) => (
          <li key={`${e.type}-${e.id}`}>
            <TimelineEventCard event={e} />
          </li>
        ))}
      </ul>
    </section>
  );
}
