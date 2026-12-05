import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getSupabaseEnv } from "./env";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://exemplo.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-teste");
});
afterEach(() => vi.unstubAllEnvs());

it("falha com mensagem clara sem a URL", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  expect(() => getSupabaseEnv()).toThrow(
    "Variável de ambiente ausente: NEXT_PUBLIC_SUPABASE_URL",
  );
});

it("falha com mensagem clara sem a anon key", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
  expect(() => getSupabaseEnv()).toThrow(
    "Variável de ambiente ausente: NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
});

it("retorna url e anonKey quando ambas existem", () => {
  expect(getSupabaseEnv()).toEqual({
    url: "https://exemplo.supabase.co",
    anonKey: "anon-teste",
  });
});
