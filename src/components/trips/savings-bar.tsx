import { authorColor } from "@/lib/theme";
import { formatBRL } from "@/lib/trip-rules";
import type { SavingsSummary } from "@/lib/savings";

/** Barra empilhada: um segmento por membro, na cor de cada um. */
export function SavingsBar({ summary }: { summary: SavingsSummary }) {
  return (
    <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
      {summary.byMember
        .filter((m) => m.percent > 0)
        .map(({ member, total, percent }) => (
          <div
            key={member.id}
            role="img"
            aria-label={`${member.display_name ?? "Membro"}: ${formatBRL(total)} (${percent}%)`}
            className="h-full"
            style={{ width: `${percent}%`, backgroundColor: authorColor(member.color) }}
          />
        ))}
    </div>
  );
}
