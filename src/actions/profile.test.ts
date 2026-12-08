import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveProfile } from "@/actions/profile";

let result: { data: unknown; error: unknown };
let written: Record<string, unknown> | null;

beforeEach(() => {
  written = null;
  vi.mocked(redirect).mockClear();
  vi.mocked(createClient).mockResolvedValue({
    auth: { getClaims: async () => ({ data: { claims: { sub: "me" } } }) },
    from: () => ({
      upsert: (row: Record<string, unknown>) => {
        written = row;
        return { select: () => ({ maybeSingle: async () => result }) };
      },
    }),
  } as never);
});

const form = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, val] of Object.entries(v)) f.set(k, val);
  return f;
};
const valid = { display_name: "user_a", shape: "circulo", color: "#2563EB" };

describe("saveProfile", () => {
  it("salvar que não grava nada mostra erro e não redireciona", async () => {
    result = { data: null, error: null };
    expect(await saveProfile({}, form(valid))).toEqual({ error: "Não foi possível salvar. Tente de novo." });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("com a linha gravada vai para o next", async () => {
    result = { data: { id: "me" }, error: null };
    await expect(saveProfile({}, form({ ...valid, next: "/filmes" }))).rejects.toThrow("REDIRECT:/filmes");
    expect(written).toMatchObject({ id: "me", display_name: "user_a" });
    expect(written).toHaveProperty("onboarded_at");
  });

  it("no /perfil não mexe em onboarded_at", async () => {
    result = { data: { id: "me" }, error: null };
    await expect(saveProfile({}, form({ ...valid, mode: "profile" }))).rejects.toThrow("REDIRECT:/");
    expect(written).not.toHaveProperty("onboarded_at");
  });
});
