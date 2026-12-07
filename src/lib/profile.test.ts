import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T,>(fn: T) => fn }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "./profile";

function client(rpc: unknown) {
  vi.mocked(createClient).mockResolvedValue({
    auth: { getClaims: async () => ({ data: { claims: { sub: "u1" } } }) },
    rpc: async () => rpc,
  } as never);
}

beforeEach(() => vi.clearAllMocks());

describe("getSessionState", () => {
  it("lança erro quando session_state falha, em vez de devolver sessão vazia", async () => {
    client({ data: null, error: { message: "timeout" } });
    await expect(getSessionState()).rejects.toThrow("session_state");
  });

  it("usuário sem espaço recebe members vazio", async () => {
    client({ data: { profile: { id: "u1", onboarded_at: "x" }, space: null, members: [] }, error: null });
    const s = await getSessionState();
    expect(s).toMatchObject({ userId: "u1", space: null, members: [], onboarded: true, hasSpace: false });
  });
});
