// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const getUser = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser } }),
}));
const search = vi.fn();
vi.mock("@/lib/places-cache", () => ({ cachedSearchPlaces: (q: string) => search(q) }));

import { GET } from "./route";
import { PlacesUnavailableError } from "@/lib/places";

const req = (q: string) => new NextRequest(`http://localhost/api/places/search?q=${encodeURIComponent(q)}`);

beforeEach(() => {
  getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
  search.mockReset();
});

describe("GET /api/places/search", () => {
  it("sem login → 401", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    expect((await GET(req("pizza"))).status).toBe(401);
  });

  it("menos de 2 letras → 400", async () => {
    const res = await GET(req(" a "));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Digite pelo menos 2 letras." });
    expect(search).not.toHaveBeenCalled();
  });

  it("Places indisponível → 503 com mensagem", async () => {
    search.mockRejectedValue(new PlacesUnavailableError("sem chave"));
    const res = await GET(req("pizza"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "Busca indisponível agora. Cadastre manualmente." });
  });

  it("ok → 200 com resultados", async () => {
    search.mockResolvedValue([{ external_id: "x" }]);
    const res = await GET(req("pizza"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ results: [{ external_id: "x" }] });
    expect(search).toHaveBeenCalledWith("pizza");
  });
});
