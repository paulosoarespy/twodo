import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/profile", () => ({ getSessionState: async () => ({ space: { id: "s" } }) }));

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { deleteTrip, unlinkItem } from "@/actions/trips";
import { deleteItem } from "@/actions/items";

/** Delete encadeável: `.eq().eq().select()` devolve `rows`. */
let rows: { id: string }[];
let removed: string[];
function deleteChain() {
  const chain = { eq: () => chain, select: async () => ({ data: rows, error: null }) };
  return chain;
}

beforeEach(() => {
  rows = [];
  removed = [];
  vi.mocked(revalidatePath).mockClear();
  vi.mocked(createClient).mockResolvedValue({
    from: (table: string) =>
      table === "entry_photos"
        ? { select: () => ({ eq: async () => ({ data: [{ path: "s/i/e1/a.webp" }, { path: "s/i/e2/b.webp" }] }) }) }
        : {
            delete: deleteChain,
            select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { space_id: "s", kind: "restaurant" } }) }) }),
          },
    storage: {
      from: () => ({
        list: async () => ({ data: [{ name: "antiga.jpg", id: "1" }, { name: "e1", id: null }] }),
        remove: async (paths: string[]) => {
          removed.push(...paths);
          return {};
        },
      }),
    },
  } as never);
});

describe("deletes que não apagam nada avisam", () => {
  it("deleteTrip com 0 linhas devolve erro", async () => {
    expect(await deleteTrip("t")).toEqual({ error: "Não foi possível apagar." });
  });
  it("deleteTrip com 1 linha segue para a lista", async () => {
    rows = [{ id: "t" }];
    await expect(deleteTrip("t")).rejects.toThrow("REDIRECT:/viagens");
  });
  it("unlinkItem com 0 linhas devolve erro", async () => {
    expect(await unlinkItem("t", "i")).toEqual({ error: "Não foi possível tirar da viagem." });
  });
  it("unlinkItem com 1 linha devolve {}", async () => {
    rows = [{ id: "i" }];
    expect(await unlinkItem("t", "i")).toEqual({});
  });
  it("deleteItem com 0 linhas devolve erro", async () => {
    expect(await deleteItem("i")).toEqual({ error: "Não foi possível apagar." });
  });
  it("deleteItem de restaurante revalida as viagens", async () => {
    rows = [{ id: "i" }];
    await expect(deleteItem("i")).rejects.toThrow("REDIRECT:/restaurantes");
    expect(revalidatePath).toHaveBeenCalledWith("/viagens", "layout");
  });
  it("deleteItem apaga as fotos das visitas (pasta de cada visita) e as antigas soltas na pasta do item", async () => {
    rows = [{ id: "i" }];
    await expect(deleteItem("i")).rejects.toThrow("REDIRECT:/restaurantes");
    expect(removed.sort()).toEqual(["s/i/antiga.jpg", "s/i/e1/a.webp", "s/i/e2/b.webp"]);
  });
  it("deleteItem que não apaga não mexe nas fotos", async () => {
    expect(await deleteItem("i")).toEqual({ error: "Não foi possível apagar." });
    expect(removed).toEqual([]);
  });
});
