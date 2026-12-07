import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { createClient } from "@/lib/supabase/server";
import { swipeItem } from "@/actions/match";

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
