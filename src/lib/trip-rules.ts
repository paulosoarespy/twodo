import { z } from "zod";

export type TripPhase = "undated" | "planned" | "ongoing" | "past";

export const TRIP_PHASE_LABEL: Record<TripPhase, string> = {
  undated: "Sem data",
  planned: "Planejada",
  ongoing: "Acontecendo",
  past: "Já fomos",
};

/** Fase da viagem pelas datas (`YYYY-MM-DD`). `today` no fuso de São Paulo (`todayISO`). Só início = viagem de um dia. */
export function tripPhase(start: string | null, end: string | null, today: string): TripPhase {
  if (!start) return "undated";
  if (today < start) return "planned";
  return today <= (end ?? start) ? "ongoing" : "past";
}

type Sortable = { phase: TripPhase; start_date: string | null; end_date: string | null; created_at: string };
const PHASE_ORDER: TripPhase[] = ["ongoing", "planned", "undated", "past"];

/** Acontecendo; Planejada (mais próxima primeiro); Sem data e Já fomos (mais recentes primeiro). */
export function sortTrips<T extends Sortable>(trips: T[]): T[] {
  return [...trips].sort((a, b) => {
    const byPhase = PHASE_ORDER.indexOf(a.phase) - PHASE_ORDER.indexOf(b.phase);
    if (byPhase) return byPhase;
    if (a.phase === "planned" || a.phase === "ongoing") return (a.start_date ?? "").localeCompare(b.start_date ?? "");
    if (a.phase === "past") return (b.end_date ?? b.start_date ?? "").localeCompare(a.end_date ?? a.start_date ?? "");
    return b.created_at.localeCompare(a.created_at);
  });
}

/** "1.234,56", "1234,5", "R$ 80" → centavos. Vazio → null. */
export function parseBRL(input: string): number | null | "invalid" {
  const s = input.replace(/^\s*R\$\s*/i, "").trim();
  if (!s) return null;
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(s)) return "invalid";
  const [int, dec = ""] = s.replace(/\./g, "").split(",");
  return Number(int) * 100 + Number(dec.padEnd(2, "0"));
}

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number): string {
  return BRL.format(cents / 100);
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const dm = (iso: string) => ({ d: Number(iso.slice(8, 10)), m: MONTHS[Number(iso.slice(5, 7)) - 1] });

/** "20–27 dez", "28 dez – 3 jan", "20 dez"; sem início → null. */
export function formatTripRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const a = dm(start);
  if (!end || end === start) return `${a.d} ${a.m}`;
  const b = dm(end);
  return a.m === b.m && start.slice(0, 4) === end.slice(0, 4) ? `${a.d}–${b.d} ${a.m}` : `${a.d} ${a.m} – ${b.d} ${b.m}`;
}

/** Dias da viagem contando ida e volta. */
export function tripDays(start: string | null, end: string | null): number | null {
  if (!start) return null;
  const ms = Date.parse(`${end ?? start}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v == null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida.");

export const tripSchema = z
  .object({
    destination: z.string().trim().min(1, "Para onde vocês vão?").max(120, "Use até 120 caracteres."),
    start_date: optionalDate,
    end_date: optionalDate,
    lodging_cost: z
      .string()
      .optional()
      .transform((v, ctx) => {
        const cents = parseBRL(v ?? "");
        if (cents === "invalid") {
          ctx.addIssue({ code: "custom", message: "Valor inválido." });
          return z.NEVER;
        }
        return cents;
      }),
    savings_goal: z
      .string()
      .optional()
      .transform((v, ctx) => {
        const cents = parseBRL(v ?? "");
        if (cents === "invalid" || cents === 0) {
          ctx.addIssue({ code: "custom", message: "Valor inválido." });
          return z.NEVER;
        }
        return cents;
      }),
    notes: z
      .string()
      .trim()
      .max(1000, "Use até 1000 caracteres nas notas.")
      .optional()
      .transform((v) => (v ? v : null)),
  })
  .superRefine((v, ctx) => {
    if (v.end_date && !v.start_date)
      ctx.addIssue({ code: "custom", path: ["start_date"], message: "Informe a ida." });
    else if (v.end_date && v.start_date && v.end_date < v.start_date)
      ctx.addIssue({ code: "custom", path: ["end_date"], message: "A volta é antes da ida." });
  })
  .transform(({ lodging_cost, savings_goal, ...rest }) => ({
    ...rest,
    lodging_cost_cents: lodging_cost,
    savings_goal_cents: savings_goal,
  }));

export type TripInput = z.infer<typeof tripSchema>;
