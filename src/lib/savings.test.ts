import { describe, expect, it } from "vitest";
import type { Member } from "@/lib/members";
import { contributionSchema, savingsSummary } from "./savings";
import { tripSchema } from "./trip-rules";

const m = [
  { id: "a", display_name: "user_a", shape: "circulo", color: null },
  { id: "b", display_name: "user_b", shape: "circulo", color: null },
] as Member[];

describe("savingsSummary", () => {
  it("metade da meta", () => {
    const s = savingsSummary(
      100000,
      [
        { author_id: "a", amount_cents: 30000 },
        { author_id: "b", amount_cents: 20000 },
      ],
      m,
    );
    expect(s).toMatchObject({ total: 50000, percent: 50, reached: false });
    expect(s.byMember.map((x) => [x.member.id, x.total, x.percent])).toEqual([
      ["a", 30000, 30],
      ["b", 20000, 20],
    ]);
  });

  it("acima da meta: 100% e atingida", () => {
    expect(savingsSummary(100000, [{ author_id: "a", amount_cents: 150000 }], m)).toMatchObject({
      percent: 100,
      reached: true,
    });
  });

  it("acima da meta: os segmentos somam 100%, sem passar", () => {
    const s = savingsSummary(
      100000,
      [
        { author_id: "a", amount_cents: 80000 },
        { author_id: "b", amount_cents: 60000 },
      ],
      m,
    );
    expect(s.byMember.map((x) => x.percent)).toEqual([57, 43]);
  });

  it("arredondamento nunca passa de 100%", () => {
    const three = [...m, { id: "c", display_name: "member", shape: "circulo", color: null } as Member];
    const s = savingsSummary(
      null,
      [
        { author_id: "a", amount_cents: 1 },
        { author_id: "b", amount_cents: 1 },
        { author_id: "c", amount_cents: 1 },
      ],
      three,
    );
    expect(s.byMember.reduce((sum, x) => sum + x.percent, 0)).toBeLessThanOrEqual(100);
  });

  it("sem meta: só o total, percentual de cada um sobre o total", () => {
    const s = savingsSummary(null, [{ author_id: "a", amount_cents: 1000 }], m);
    expect(s).toMatchObject({ goal: null, percent: null, total: 1000, reached: false });
    expect(s.byMember[0].percent).toBe(100);
  });

  it("membros sem aporte entram com 0", () => {
    expect(savingsSummary(100000, [], m).byMember.map((x) => x.total)).toEqual([0, 0]);
    expect(savingsSummary(null, [], m).byMember.map((x) => x.percent)).toEqual([0, 0]);
  });

  it("aporte de ex-membro conta no total", () => {
    expect(savingsSummary(null, [{ author_id: "x", amount_cents: 500 }], m).total).toBe(500);
  });
});

describe("contributionSchema", () => {
  const today = "2026-12-07";
  const msg = (v: Record<string, string>) => contributionSchema(today).safeParse(v).error?.issues[0].message;
  it("valor inválido", () => {
    for (const amount of ["0", "-5", "abc", ""]) expect(msg({ amount, date: today })).toBe("Valor inválido.");
  });
  it("data no futuro", () => {
    expect(msg({ amount: "10", date: "2026-12-08" })).toBe("A data não pode ser no futuro.");
  });
  it("válido", () => {
    expect(contributionSchema(today).parse({ amount: "1.234,56", date: today, note: " férias " })).toEqual({
      amount_cents: 123456,
      date: today,
      note: "férias",
    });
  });
  it("nota até 200", () => {
    expect(contributionSchema(today).safeParse({ amount: "1", date: today, note: "a".repeat(201) }).success).toBe(false);
  });
});

describe("tripSchema com meta", () => {
  it("meta em centavos; vazia vira null; zero é inválida", () => {
    expect(tripSchema.parse({ destination: "x", savings_goal: "5.000" }).savings_goal_cents).toBe(500000);
    expect(tripSchema.parse({ destination: "x" }).savings_goal_cents).toBeNull();
    expect(tripSchema.safeParse({ destination: "x", savings_goal: "0" }).error?.issues[0].message).toBe("Valor inválido.");
  });
});

describe("savingsSummary com ex-membro", () => {
  it("aporte de quem saiu entra como 'Ex-membro' e a soma fecha com o total", () => {
    const m = [{ id: "a", display_name: "user_a", shape: "circulo", color: null }] as Member[];
    const s = savingsSummary(100000, [{ author_id: "a", amount_cents: 30000 }, { author_id: "z", amount_cents: 20000 }], m);
    expect(s.byMember.map((x) => x.member.display_name)).toEqual(["user_a", "Ex-membro"]);
    expect(s.byMember.reduce((sum, x) => sum + x.total, 0)).toBe(s.total);
  });
  it("sem aporte de ex-membro, não aparece", () => {
    const m = [{ id: "a", display_name: "user_a", shape: "circulo", color: null }] as Member[];
    expect(savingsSummary(null, [], m).byMember).toHaveLength(1);
  });
});
