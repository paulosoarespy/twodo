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

const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0);

export function savingsSummary(
  goal: number | null,
  contributions: { author_id: string; amount_cents: number }[],
  members: Member[],
): SavingsSummary {
  const total = contributions.reduce((sum, c) => sum + c.amount_cents, 0);
  // Passou da meta (ou sem meta): os segmentos dividem o total, para a barra somar no máximo 100%.
  const base = goal != null && total <= goal ? goal : total;
  return {
    total,
    goal,
    percent: goal ? pct(total, goal) : null,
    reached: goal != null && total >= goal,
    byMember: members.map((member) => {
      const own = contributions.filter((c) => c.author_id === member.id).reduce((s, c) => s + c.amount_cents, 0);
      return { member, total: own, percent: pct(own, base) };
    }),
  };
}

export function contributionSchema(today: string) {
  return z.object({
    amount: z.string().transform((v, ctx) => {
      const cents = parseBRL(v);
      if (cents === "invalid" || cents == null || cents <= 0) {
        ctx.addIssue({ code: "custom", message: "Valor inválido." });
        return z.NEVER;
      }
      return cents;
    }),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
      .refine((d) => d <= today, "A data não pode ser no futuro."),
    note: z
      .string()
      .trim()
      .max(200, "Use até 200 caracteres.")
      .optional()
      .transform((v) => (v ? v : null)),
  }).transform(({ amount, ...rest }) => ({ amount_cents: amount, ...rest }));
}
