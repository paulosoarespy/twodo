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

const dayMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** Dias que faltam até `start` (`YYYY-MM-DD`). */
export function daysUntil(start: string, today: string): number {
  return Math.round((dayMs(start) - dayMs(today)) / 86_400_000);
}

/** Dia da viagem em que `today` cai (a ida é o dia 1). */
export function tripDayOf(start: string, today: string): number {
  return daysUntil(today, start) + 1;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const opt = z.string().optional();

/** Primeira mensagem de cada campo (para mostrar todos os erros de uma vez). */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "form")] ??= issue.message;
  return out;
}

/**
 * Todas as checagens ficam num `superRefine` sobre strings soltas: assim um erro
 * (ex.: custo inválido) não impede que os outros (ex.: datas) apareçam juntos.
 */
export const tripSchema = z
  .object({ destination: opt, start_date: opt, end_date: opt, lodging_cost: opt, savings_goal: opt, notes: opt })
  .superRefine((v, ctx) => {
    const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const destination = (v.destination ?? "").trim();
    if (!destination) add("destination", "Para onde vocês vão?");
    else if (destination.length > 120) add("destination", "Use até 120 caracteres.");
    const start = v.start_date?.trim() || null;
    const end = v.end_date?.trim() || null;
    if (start && !DATE_RE.test(start)) add("start_date", "Data inválida.");
    if (end && !DATE_RE.test(end)) add("end_date", "Data inválida.");
    if (end && !start) add("start_date", "Informe a ida.");
    else if (start && end && DATE_RE.test(start) && DATE_RE.test(end) && end < start)
      add("end_date", "A volta é antes da ida.");
    if (parseBRL(v.lodging_cost ?? "") === "invalid") add("lodging_cost", "Valor inválido.");
    const goal = parseBRL(v.savings_goal ?? "");
    if (goal === "invalid" || goal === 0) add("savings_goal", "Valor inválido.");
    if ((v.notes ?? "").trim().length > 1000) add("notes", "Use até 1000 caracteres nas notas.");
  })
  .transform((v) => ({
    destination: (v.destination ?? "").trim(),
    start_date: v.start_date?.trim() || null,
    end_date: v.end_date?.trim() || null,
    notes: v.notes?.trim() || null,
    lodging_cost_cents: parseBRL(v.lodging_cost ?? "") as number | null,
    savings_goal_cents: parseBRL(v.savings_goal ?? "") as number | null,
  }));

export type TripInput = z.infer<typeof tripSchema>;
