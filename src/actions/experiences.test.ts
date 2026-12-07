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
import { addExperience } from "@/actions/experiences";

let inserted: Record<string, unknown> | null;

beforeEach(() => {
  inserted = null;
  vi.mocked(createClient).mockResolvedValue({
    from: () => ({
      insert: (row: Record<string, unknown>) => {
        inserted = row;
        return { select: () => ({ single: async () => ({ data: { id: "e1" } }) }) };
      },
    }),
  } as never);
});

const form = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, val] of Object.entries(v)) f.set(k, val);
  return f;
};

describe("addExperience", () => {
  it("grava experiência manual e vai para a página dela", async () => {
    await expect(
      addExperience({}, form({ title: "Nadar com golfinhos", place: "Noronha", link: "", status: "done" })),
    ).rejects.toThrow("REDIRECT:/experiencias/e1");
    expect(inserted).toMatchObject({
      kind: "experience",
      source: "manual",
      status: "done",
      title: "Nadar com golfinhos",
      metadata: { place: "Noronha", link: null },
    });
  });
  it("título vazio devolve erro sem gravar", async () => {
    expect((await addExperience({}, form({ title: " " }))).error).toBe("Dê um nome à experiência.");
    expect(inserted).toBeNull();
  });
});
