// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const getClaims = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims } }),
}));
const search = vi.fn();
vi.mock("@/lib/places-cache", () => ({ cachedSearchPlaces: (...a: unknown[]) => search(...a) }));

import { GET } from "./route";

const req = (q: string, near?: string) =>
  new NextRequest(`http://localhost/api/places/search?q=${encodeURIComponent(q)}${near ? `&near=${encodeURIComponent(near)}` : ""}`);

beforeEach(() => {
  getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
  search.mockReset();
});

describe("GET /api/places/search", () => {
  it("sem login → 401", async () => {
    getClaims.mockResolvedValue({ data: null });
    expect((await GET(req("pizza"))).status).toBe(401);
  });

  it("menos de 2 letras → 400", async () => {
    const res = await GET(req(" a "));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Digite pelo menos 2 letras." });
    expect(search).not.toHaveBeenCalled();
  });

  it("Places indisponível → 503 com mensagem", async () => {
    search.mockResolvedValue({ ok: false });
    const res = await GET(req("pizza"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "Busca indisponível agora. Cadastre manualmente." });
  });

  it("ok → 200 com resultados", async () => {
    search.mockResolvedValue({ ok: true, results: [{ external_id: "x" }] });
    const res = await GET(req("Pizza"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ results: [{ external_id: "x" }] });
    expect(search).toHaveBeenCalledWith("pizza", expect.any(String), null);
  });

  it("near válido vai arredondado para a busca", async () => {
    search.mockResolvedValue({ ok: true, results: [] });
    await GET(req("pizza", "-47.9319,-19.7483"));
    expect(search).toHaveBeenCalledWith("pizza", expect.any(String), "-47.93,-19.75");
  });

  it("near inválido é ignorado", async () => {
    search.mockResolvedValue({ ok: true, results: [] });
    await GET(req("pizza", "abc"));
    expect(search).toHaveBeenCalledWith("pizza", expect.any(String), null);
  });
});
