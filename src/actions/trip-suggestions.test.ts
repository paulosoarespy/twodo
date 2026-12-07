import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/profile", () => ({ getSessionState: async () => ({ space: { id: "s" } }) }));

import { createClient } from "@/lib/supabase/server";
import { addSuggestedRestaurant, chooseLodging } from "@/actions/trips";
import type { PlaceResult } from "@/lib/places/types";

type Err = { code?: string; message: string } | null;
let calls: { table: string; op: string; value?: unknown }[];
let itemInsertError: Err;
let linkError: Err;

const result = (v: unknown) => ({
  select: () => ({ single: async () => v }),
  then: (r: (x: unknown) => unknown) => Promise.resolve(v).then(r),
});

beforeEach(() => {
  calls = [];
  itemInsertError = null;
  linkError = null;
  vi.mocked(createClient).mockResolvedValue({
    from: (table: string) => ({
      insert: (value: unknown) => {
        calls.push({ table, op: "insert", value });
        if (table === "items") return result(itemInsertError ? { error: itemInsertError } : { data: { id: "new" }, error: null });
        return result({ error: linkError });
      },
      select: () => {
        const q = {
          eq: (col: string, val: unknown) => {
            calls.push({ table, op: `eq:${col}`, value: val });
            return q;
          },
          maybeSingle: async () => ({ data: { id: "old" }, error: null }),
        };
        return q;
      },
      update: (value: unknown) => {
        calls.push({ table, op: "update", value });
        return { eq: () => ({ select: async () => ({ data: [{ id: "t1" }], error: null }) }) };
      },
    }),
  } as never);
});

const place: PlaceResult = {
  source: "geoapify",
  external_id: "p1",
  title: "Cantina user_a",
  image_url: null,
  metadata: {
    address: "Rua A",
    google_rating: null,
    google_ratings_count: null,
    category: "Restaurante",
    maps_url: "https://www.google.com/maps/search/?api=1&query=1,2",
    lat: 1,
    lng: 2,
    photo_name: null,
  },
};

describe("addSuggestedRestaurant", () => {
  it("cria o restaurante em 'quero ir' e liga à viagem", async () => {
    await expect(addSuggestedRestaurant("t1", place)).resolves.toEqual({});
    const item = calls.find((c) => c.table === "items" && c.op === "insert")?.value as Record<string, unknown>;
    expect(item).toMatchObject({ kind: "restaurant", status: "want", source: "geoapify", external_id: "p1" });
    expect(calls.find((c) => c.table === "trip_items")?.value).toMatchObject({ trip_id: "t1", item_id: "new" });
  });

  it("restaurante já na lista: liga o existente sem inserir de novo", async () => {
    itemInsertError = { code: "23505", message: "duplicate" };
    await expect(addSuggestedRestaurant("t1", place)).resolves.toEqual({});
    expect(calls.filter((c) => c.table === "items" && c.op === "insert")).toHaveLength(1);
    expect(calls).toContainEqual({ table: "items", op: "eq:external_id", value: "p1" });
    expect(calls.find((c) => c.table === "trip_items")?.value).toMatchObject({ item_id: "old" });
  });

  it("já ligado à viagem não é erro", async () => {
    linkError = { code: "23505", message: "duplicate" };
    await expect(addSuggestedRestaurant("t1", place)).resolves.toEqual({});
  });

  it("lugar inválido não grava nada", async () => {
    const r = await addSuggestedRestaurant("t1", { ...place, title: "" });
    expect(r.error).toBeTruthy();
    expect(calls).toHaveLength(0);
  });
});

describe("chooseLodging", () => {
  it("grava nome e link do hotel", async () => {
    await expect(chooseLodging("t1", { ...place, title: "Hotel user_b" })).resolves.toEqual({});
    expect(calls.find((c) => c.op === "update")?.value).toEqual({
      lodging_name: "Hotel user_b",
      lodging_url: "https://www.google.com/maps/search/?api=1&query=1,2",
    });
  });

  it("link fora do Google Maps é recusado sem gravar", async () => {
    const evil = { ...place, metadata: { ...place.metadata, maps_url: "https://phishing.example/x" } };
    const r = await chooseLodging("t1", evil);
    expect(r.error).toBeTruthy();
    expect(calls.find((c) => c.op === "update")).toBeUndefined();
  });

  it("null limpa a hospedagem", async () => {
    await chooseLodging("t1", null);
    expect(calls.find((c) => c.op === "update")?.value).toEqual({ lodging_name: null, lodging_url: null });
  });
});
