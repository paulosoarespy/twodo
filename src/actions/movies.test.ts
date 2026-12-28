import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/profile", () => ({ getSessionState: async () => ({ space: { id: "s" } }) }));
const cachedMovie = vi.fn();
vi.mock("@/lib/tmdb-cache", () => ({ cachedMovie: (id: number) => cachedMovie(id) }));

import { createClient } from "@/lib/supabase/server";
import { addManualMovie, addMovie, quickAddMovie } from "@/actions/movies";
import { deleteItem, toggleRewatch } from "@/actions/items";
import { saveRating } from "@/actions/ratings";

const movie = {
  external_id: "10",
  title: "Título do TMDB",
  image_url: null,
  metadata: { year: 2020, overview: null, genres: [], genre_ids: [], tmdb_rating: null, runtime: null, original_title: null },
};

let inserted: Record<string, unknown> | null;
let insertError: { code: string; message: string } | null;
let upserted: unknown;
let itemKind = "movie";

function chain(result: unknown) {
  const c: Record<string, unknown> = {};
  for (const m of ["select", "eq", "delete"]) c[m] = () => c;
  c.maybeSingle = async () => result;
  c.single = async () => result;
  c.then = (r: (v: unknown) => unknown) => Promise.resolve({ data: [{ id: "x" }], error: null }).then(r);
  return c;
}

beforeEach(() => {
  inserted = null;
  insertError = null;
  upserted = null;
  itemKind = "movie";
  cachedMovie.mockReset();
  vi.mocked(createClient).mockResolvedValue({
    auth: { getClaims: async () => ({ data: { claims: { sub: "me" } } }) },
    rpc: async () => ({ data: [], error: null }),
    storage: { from: () => ({ list: async () => ({ data: [] }), remove: async () => ({}) }) },
    from: (table: string) => {
      if (table === "items")
        return {
          ...chain({ data: { id: "m1", space_id: "s", status: "done", kind: itemKind } }),
          insert: (row: Record<string, unknown>) => {
            inserted = row;
            return { select: () => ({ single: async () => (insertError ? { error: insertError } : { data: { id: "m1" } }) }) };
          },
        };
      if (table === "item_stats") return chain({ data: { visit_count: 1 } });
      if (table === "entry_photos") return { select: () => ({ eq: async () => ({ data: [] }) }) };
      return {
        upsert: async (row: unknown) => {
          upserted = row;
          return { error: null };
        },
      };
    },
  } as never);
});

describe("addMovie", () => {
  it.each([1.5, -1, 0])("id inválido %s não chama o TMDB", async (id) => {
    expect((await addMovie(id, "want")).error).toBeTruthy();
    expect(cachedMovie).not.toHaveBeenCalled();
  });

  it("TMDB fora → mensagem", async () => {
    cachedMovie.mockResolvedValue({ ok: false });
    expect(await addMovie(10, "want")).toEqual({ error: "Busca indisponível agora." });
  });

  it("filme inexistente → mensagem", async () => {
    cachedMovie.mockResolvedValue({ ok: true, value: null });
    expect(await addMovie(10, "want")).toEqual({ error: "Filme não encontrado." });
  });

  it("grava os dados do TMDB e vai para a página do filme", async () => {
    cachedMovie.mockResolvedValue({ ok: true, value: movie });
    await expect(addMovie(10, "want")).rejects.toThrow("REDIRECT:/filmes/m1");
    expect(inserted).toMatchObject({ kind: "movie", source: "tmdb", external_id: "10", title: "Título do TMDB", status: "want" });
  });

  it("duplicado → mensagem de filme", async () => {
    cachedMovie.mockResolvedValue({ ok: true, value: movie });
    insertError = { code: "23505", message: "dup" };
    expect(await addMovie(10, "want")).toEqual({ error: "Esse filme já está na lista" });
  });
});

describe("ações por frente", () => {
  it("apagar filme volta para /filmes", async () => {
    await expect(deleteItem("m1")).rejects.toThrow("REDIRECT:/filmes");
  });

  const film = (over: Record<string, string> = {}) => {
    const f = new FormData();
    const all = { fotografia: "5", musica: "4", suspense: "na", atores: "3", plot_twist: "na", ...over };
    for (const [k, v] of Object.entries(all)) f.set(k, v);
    return f;
  };

  it("filme grava só os critérios avaliados; \"não se aplica\" fica de fora", async () => {
    expect((await saveRating("m1", {}, film())).ok).toBe(true);
    expect((upserted as { criteria: unknown }).criteria).toEqual({ fotografia: 5, musica: 4, atores: 3 });
    expect((await saveRating("m1", {}, film({ suspense: "2" }))).ok).toBe(true);
    expect((upserted as { criteria: unknown }).criteria).toEqual({ fotografia: 5, musica: 4, suspense: 2, atores: 3 });
  });

  it.each<Record<string, string>>([{ fotografia: "6" }, { musica: "" }, { suspense: "" }, { atores: "na" }])(
    "filme rejeita %o",
    async (over) => {
      expect((await saveRating("m1", {}, film(over))).error).toMatch(/^Dê nota para todos os critérios/);
    },
  );
});

describe("nota de experiência", () => {
  it("grava {nota:4}", async () => {
    itemKind = "experience";
    const f = new FormData();
    f.set("nota", "4");
    expect((await saveRating("e1", {}, f)).ok).toBe(true);
    expect(upserted).toMatchObject({ criteria: { nota: 4 } });
  });
});

describe("toggleRewatch", () => {
  it("restaurante devolve erro e não altera nada", async () => {
    const update = vi.fn();
    vi.mocked(createClient).mockResolvedValue({
      from: () => ({ ...chain({ data: { kind: "restaurant", favorite: false, rewatch: false } }), update }),
    } as never);
    expect((await toggleRewatch("r1")).error).toBe("Só filmes podem ir para rever.");
    expect(update).not.toHaveBeenCalled();
  });
});

describe("addManualMovie já assistido", () => {
  it("grava status done e vai para a página do filme", async () => {
    const f = new FormData();
    f.set("title", "Filme manual");
    f.set("status", "done");
    await expect(addManualMovie({}, f)).rejects.toThrow("REDIRECT:/filmes/m1");
    expect(inserted).toMatchObject({ kind: "movie", status: "done", source: "manual" });
  });
});

describe("quickAddMovie", () => {
  it("adiciona sem redirecionar e devolve o id", async () => {
    cachedMovie.mockResolvedValue({ ok: true, value: movie });
    expect(await quickAddMovie(10, "want")).toEqual({ id: "m1" });
    expect(inserted).toMatchObject({ kind: "movie", status: "want", source: "tmdb", external_id: "10", space_id: "s" });
  });

  it("filme já no espaço devolve o id existente sem erro", async () => {
    cachedMovie.mockResolvedValue({ ok: true, value: movie });
    insertError = { code: "23505", message: "duplicate" };
    expect(await quickAddMovie(10, "want")).toEqual({ id: "m1" });
  });

  it("lista inválida não chama o TMDB", async () => {
    expect((await quickAddMovie(10, "rewatch" as never)).error).toBeTruthy();
    expect(cachedMovie).not.toHaveBeenCalled();
  });
});
