import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/profile", () => ({ getSessionState: async () => ({ space: { id: "s" } }) }));
vi.mock("@/lib/format", async (orig) => ({ ...(await orig<object>()), todayISO: () => "2026-12-07" }));

import { createClient } from "@/lib/supabase/server";
import { addContribution, deleteContribution } from "@/actions/savings";

let inserted: Record<string, unknown> | null;
let deleted: unknown[] = [];

beforeEach(() => {
  inserted = null;
  deleted = [];
  vi.mocked(createClient).mockResolvedValue({
    from: () => ({
      insert: async (row: Record<string, unknown>) => {
        inserted = row;
        return { error: null };
      },
      delete: () => ({
        eq: (_: string, id: string) => ({
          select: async () => {
            deleted.push(id);
            return { data: id === "mine" ? [{ id }] : [], error: null };
          },
        }),
      }),
    }),
  } as never);
});

const form = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, val] of Object.entries(v)) f.set(k, val);
  return f;
};

describe("addContribution", () => {
  it("grava o aporte em centavos", async () => {
    const r = await addContribution("t1", {}, form({ amount: "250,50", date: "2026-12-07", note: "" }));
    expect(r).toEqual({ ok: true });
    expect(inserted).toEqual({ trip_id: "t1", space_id: "s", amount_cents: 25050, date: "2026-12-07", note: null });
  });

  it("valor inválido não grava", async () => {
    const r = await addContribution("t1", {}, form({ amount: "abc", date: "2026-12-07" }));
    expect(r.fieldErrors?.amount).toBe("Valor inválido.");
    expect(inserted).toBeNull();
  });

  it("data no futuro não grava", async () => {
    const r = await addContribution("t1", {}, form({ amount: "10", date: "2026-12-08" }));
    expect(r.fieldErrors?.date).toBe("A data não pode ser no futuro.");
    expect(inserted).toBeNull();
  });
});

describe("deleteContribution", () => {
  it("apaga o próprio aporte", async () => {
    await expect(deleteContribution("mine")).resolves.toEqual({});
  });
  it("aporte de outro membro (RLS não apaga nada) devolve erro", async () => {
    await expect(deleteContribution("other")).resolves.toEqual({ error: "Só quem guardou pode apagar." });
  });
});

describe("addContribution com vários erros", () => {
  it("devolve valor e data juntos", async () => {
    const r = await addContribution("t", {}, form({ amount: "0", date: "2026-12-08" }));
    expect(r.fieldErrors).toMatchObject({ amount: "Valor inválido.", date: "A data não pode ser no futuro." });
    expect(inserted).toBeNull();
  });
});
