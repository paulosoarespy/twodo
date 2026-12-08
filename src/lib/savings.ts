import { z } from "zod";
import type { Member } from "@/lib/members";
import { parseBRL } from "@/lib/trip-rules";

export type Contribution = {
  id: string;
  author: Member;
  amount_cents: number;
  date: string;
  note: string | null;
};

export type SavingsSummary = {
  total: number;
  goal: number | null;
  /** 0–100, ou null sem meta. */
  percent: number | null;
  reached: boolean;
  /** Percentual de cada um sobre a meta (ou sobre o total, sem meta). */
  byMember: { member: Member; total: number; percent: number }[];
};

/** Mesmo "Ex-membro" neutro do `authorOf` das outras frentes. */
export const EX_MEMBER: Member = { id: "ex", display_name: "Ex-membro", shape: "hexagono", color: null };

const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0);

export function savingsSummary(
  goal: number | null,
  contributions: { author_id: string; amount_cents: number }[],
  members: Member[],
): SavingsSummary {
  const total = contributions.reduce((sum, c) => sum + c.amount_cents, 0);
  // Passou da meta (ou sem meta): os segmentos dividem o total, para a barra somar no máximo 100%.
  const base = goal != null && total <= goal ? goal : total;
  // Aportes de quem saiu do espaço continuam no total e ganham um segmento próprio.
  const ids = new Set(members.map((m) => m.id));
  const exTotal = contributions.filter((c) => !ids.has(c.author_id)).reduce((s, c) => s + c.amount_cents, 0);
  return {
    total,
    goal,
    percent: goal ? pct(total, goal) : null,
    reached: goal != null && total >= goal,
    byMember: [
      ...members.map((member) => {
        const own = contributions.filter((c) => c.author_id === member.id).reduce((s, c) => s + c.amount_cents, 0);
        return { member, total: own, percent: pct(own, base) };
      }),
      ...(exTotal > 0 ? [{ member: EX_MEMBER, total: exTotal, percent: pct(exTotal, base) }] : []),
    ],
  };
}

export function contributionSchema(today: string) {
  return z
    .object({ amount: z.string().optional(), date: z.string().optional(), note: z.string().optional() })
    .superRefine((v, ctx) => {
      const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
      const cents = parseBRL(v.amount ?? "");
      if (cents === "invalid" || cents == null || cents <= 0) add("amount", "Valor inválido.");
      const date = v.date ?? "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) add("date", "Data inválida.");
      else if (date > today) add("date", "A data não pode ser no futuro.");
      if ((v.note ?? "").trim().length > 200) add("note", "Use até 200 caracteres.");
    })
    .transform((v) => ({
      amount_cents: parseBRL(v.amount ?? "") as number,
      date: v.date as string,
      note: v.note?.trim() || null,
    }));
}
