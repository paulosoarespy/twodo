"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteContribution } from "@/actions/savings";
import { Avatar } from "@/components/brand/avatar";
import { ContributionForm } from "@/components/trips/contribution-form";
import { SavingsBar } from "@/components/trips/savings-bar";
import { toShape } from "@/lib/avatar-shapes";
import { formatDate } from "@/lib/format";
import { authorColor } from "@/lib/theme";
import { formatBRL } from "@/lib/trip-rules";
import type { Contribution, SavingsSummary } from "@/lib/savings";

const VISIBLE = 5;

function DeleteContribution({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
    <button
      type="button"
      aria-label="Apagar aporte"
      disabled={pending}
      className="p-1 text-muted-foreground hover:text-destructive"
      onClick={() => {
        if (!confirm("Apagar este aporte?")) return;
        start(async () => setError((await deleteContribution(id)).error ?? null));
      }}
    >
      <Trash2 className="size-4" />
    </button>
    {error && (
      <p role="alert" className="text-xs text-destructive">
        {error}
      </p>
    )}
    </>
  );
}

export function SavingsCard({
  tripId,
  today,
  viewerId,
  summary,
  contributions,
}: {
  tripId: string;
  today: string;
  viewerId: string;
  summary: SavingsSummary;
  contributions: Contribution[];
}) {
  const [all, setAll] = useState(false);
  const shown = all ? contributions : contributions.slice(0, VISIBLE);

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{summary.goal ? "Meta de economia" : "Quanto guardamos"}</h2>
        {summary.reached && (
          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-strong">
            Meta atingida!
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm">
          {summary.goal
            ? `Guardado ${formatBRL(summary.total)} de ${formatBRL(summary.goal)}`
            : `Guardado ${formatBRL(summary.total)}`}
        </p>
        {summary.percent != null && <span className="text-sm font-semibold">{`${summary.percent}%`}</span>}
      </div>
      {summary.total > 0 && <SavingsBar summary={summary} />}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {summary.byMember.map(({ member, total }) => (
          <li key={member.id} className="flex items-center gap-1">
            <Avatar shape={toShape(member.shape)} color={authorColor(member.color)} size={16} />
            {`${member.display_name ?? "Membro"}: ${formatBRL(total)}`}
          </li>
        ))}
      </ul>
      {shown.length > 0 && (
        <ul className="flex flex-col divide-y">
          {shown.map((c) => (
            <li key={c.id} className="flex items-center gap-2 py-2 text-sm">
              <Avatar
                shape={toShape(c.author.shape)}
                color={authorColor(c.author.color)}
                size={20}
                title={c.author.display_name ?? undefined}
              />
              <div className="flex flex-1 flex-col">
                <span className="font-medium">{formatBRL(c.amount_cents)}</span>
                <span className="text-xs text-muted-foreground">
                  {[formatDate(c.date), c.note].filter(Boolean).join(" · ")}
                </span>
              </div>
              {c.author.id === viewerId && <DeleteContribution id={c.id} />}
            </li>
          ))}
        </ul>
      )}
      {!all && contributions.length > VISIBLE && (
        <button type="button" className="self-start text-sm text-primary-strong" onClick={() => setAll(true)}>
          Ver todos
        </button>
      )}
      <ContributionForm tripId={tripId} today={today} />
    </section>
  );
}
