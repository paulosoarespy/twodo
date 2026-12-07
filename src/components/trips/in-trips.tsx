import Link from "next/link";
import { Plane } from "lucide-react";

/** "Na viagem: <destino>" na página de um restaurante ou experiência. */
export function InTrips({ trips }: { trips: { id: string; destination: string }[] }) {
  if (!trips.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
      <Plane className="size-4" aria-hidden="true" />
      Na viagem:
      {trips.map((t, i) => (
        <Link key={t.id} href={`/viagens/${t.id}`} className="text-primary-strong underline">
          {t.destination}
          {i < trips.length - 1 ? "," : ""}
        </Link>
      ))}
    </p>
  );
}
