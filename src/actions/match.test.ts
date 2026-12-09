import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { createClient } from "@/lib/supabase/server";
import { markMatchesSeen, swipeItem } from "@/actions/match";

let rpcResult: { data: unknown; error: { message: string } | null };
let rpcCall: { fn: string; args: unknown } | null;

beforeEach(() => {
  rpcCall = null;
  rpcResult = { data: false, error: null };
  vi.mocked(createClient).mockResolvedValue({
    rpc: async (fn: string, args: unknown) => {
      rpcCall = { fn, args };
      return rpcResult;
    },
  } as never);
});

describe("swipeItem", () => {
  it("chama a RPC e devolve o match", async () => {
    rpcResult = { data: true, error: null };
    expect(await swipeItem("i1", "like")).toEqual({ matched: true });
    expect(rpcCall).toEqual({ fn: "swipe", args: { p_item_id: "i1", p_choice: "like" } });
  });

  it("item que saiu da lista vira mensagem", async () => {
    rpcResult = { data: null, error: { message: "item_not_found" } };
    expect(await swipeItem("i1", "pass")).toEqual({ error: "Esse item não está mais na lista." });
  });

  it("escolha inválida não chega ao banco", async () => {
    expect(await swipeItem("i1", "talvez" as never)).toEqual({ error: "Escolha inválida." });
    expect(rpcCall).toBeNull();
  });
});

describe("markMatchesSeen", () => {
  const A = "11111111-1111-4111-8111-111111111111";
  const B = "22222222-2222-4222-8222-222222222222";

  it("marca os ids recebidos", async () => {
    rpcResult = { data: null, error: null };
    expect(await markMatchesSeen([A, B])).toEqual({});
    expect(rpcCall).toEqual({ fn: "mark_matches_seen", args: { p_item_ids: [A, B] } });
  });

  it("lista vazia ou id inválido não vai ao banco", async () => {
    expect(await markMatchesSeen([])).toEqual({});
    expect(await markMatchesSeen(["x"])).toEqual({ error: "Lista inválida." });
    expect(rpcCall).toBeNull();
  });
});
