import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/profile", () => ({ getSessionState: async () => ({ space: { id: "s" } }) }));

import { createClient } from "@/lib/supabase/server";
import { createTrip, linkItem } from "@/actions/trips";

let inserted: Record<string, unknown> | null;
let insertError: { code?: string; message: string } | null;

beforeEach(() => {
  inserted = null;
  insertError = null;
  vi.mocked(createClient).mockResolvedValue({
    from: () => ({
      insert: (row: Record<string, unknown>) => {
        inserted = row;
        const result = insertError ? { error: insertError } : { data: { id: "t1" }, error: null };
        return { select: () => ({ single: async () => result }), then: (r: (v: unknown) => unknown) => Promise.resolve(result).then(r) };
      },
    }),
  } as never);
});

const form = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, val] of Object.entries(v)) f.set(k, val);
  return f;
};

describe("createTrip", () => {
  it("grava a viagem e vai para a página dela", async () => {
    await expect(
      createTrip(
        {},
        form({ destination: "Noronha", start_date: "2026-12-20", end_date: "2026-12-27", lodging_cost: "1.234,56", notes: "n" }),
      ),
    ).rejects.toThrow("REDIRECT:/viagens/t1");
    expect(inserted).toEqual({
      space_id: "s",
      destination: "Noronha",
      start_date: "2026-12-20",
      end_date: "2026-12-27",
      lodging_cost_cents: 123456,
      savings_goal_cents: null,
      notes: "n",
    });
  });
  it("sem destino devolve erro do campo sem gravar", async () => {
    const r = await createTrip({}, form({ destination: "" }));
    expect(r.fieldErrors?.destination).toBe("Para onde vocês vão?");
    expect(inserted).toBeNull();
  });
});

describe("linkItem", () => {
  it("item de outro espaço vira mensagem", async () => {
    insertError = { message: "item_not_in_space" };
    expect((await linkItem("t1", "i1")).error).toBe("Não dá para adicionar esse item.");
  });
  it("duplicado vira mensagem", async () => {
    insertError = { code: "23505", message: "duplicate" };
    expect((await linkItem("t1", "i1")).error).toBe("Já está nessa viagem.");
  });
});

describe("createTrip com vários erros", () => {
  it("devolve todos os erros de campo de uma vez", async () => {
    const r = await createTrip({}, form({ destination: "", start_date: "2026-12-20", end_date: "2026-12-19", lodging_cost: "abc" }));
    expect(r.fieldErrors).toMatchObject({
      destination: "Para onde vocês vão?",
      end_date: "A volta é antes da ida.",
      lodging_cost: "Valor inválido.",
    });
    expect(inserted).toBeNull();
  });
});
