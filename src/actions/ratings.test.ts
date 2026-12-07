import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { createClient } from "@/lib/supabase/server";
import { saveRating } from "@/actions/ratings";

const ME = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";
let authors: string[];

function chain(result: unknown) {
  const c: Record<string, unknown> = {};
  for (const m of ["select", "eq"]) c[m] = () => c;
  c.maybeSingle = async () => result;
  return c;
}

beforeEach(() => {
  authors = [OTHER];
  vi.mocked(createClient).mockResolvedValue({
    auth: { getClaims: async () => ({ data: { claims: { sub: ME } } }) },
    rpc: async () => ({ data: [...authors], error: null }),
    from: (table: string) => {
      if (table === "items") return chain({ data: { id: "i", space_id: "s", status: "done" } });
      if (table === "item_stats") return chain({ data: { visit_count: 1 } });
      return {
        upsert: async () => {
          authors.push(ME);
          return { error: null };
        },
      };
    },
  } as never);
});

const form = () => {
  const f = new FormData();
  f.set("ambiente", "4");
  f.set("comida", "4");
  f.set("atendimento", "4");
  return f;
};

describe("saveRating", () => {
  it("revela na primeira avaliação quando o outro já avaliou", async () => {
    expect(await saveRating("i", {}, form())).toEqual({ ok: true, revealed: true });
    expect(await saveRating("i", {}, form())).toEqual({ ok: true, revealed: false });
  });
});
