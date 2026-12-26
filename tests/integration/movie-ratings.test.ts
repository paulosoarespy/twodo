import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let spaceId: string;
let wantMovie: string;
let doneMovie: string;
let restaurant: string;

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  const { data } = await userA.client.rpc("create_space", {});
  spaceId = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });

  const insert = async (kind: string, title: string) =>
    (
      await userA.client
        .from("items")
        .insert({ space_id: spaceId, kind, source: "manual", title })
        .select("id")
        .single()
    ).data!.id;
  wantMovie = await insert("movie", "Filme para ver");
  doneMovie = await insert("movie", "Filme visto");
  restaurant = await insert("restaurant", "Restaurante");
  for (const id of [doneMovie, restaurant]) {
    const { error } = await userA.client.from("entries").insert({ item_id: id, space_id: spaceId });
    if (error) throw error;
  }
});

afterAll(cleanup);

const rate = (user: TestUser, itemId: string, criteria: Record<string, number>) =>
  user.client
    .from("ratings")
    .upsert({ item_id: itemId, space_id: spaceId, criteria }, { onConflict: "item_id,author_id" })
    .select();

describe("nota de filme", () => {
  it("filme assistido aceita {nota}", async () => {
    const { error } = await rate(userA, doneMovie, { nota: 4 });
    expect(error).toBeNull();
  });

  it.each<Record<string, number>>([{ nota: 6 }, { nota: 0 }, { nota: 4, comida: 3 }, { ambiente: 4, comida: 4, atendimento: 4 }])(
    "rejeita %o",
    async (criteria) => {
      const { error } = await rate(userB, doneMovie, criteria);
      expect(error?.message).toContain("invalid_criteria");
    },
  );

  it("filme aceita critérios, com suspense e plot twist opcionais", async () => {
    const base = { fotografia: 5, musica: 4, atores: 3 };
    expect((await rate(userA, doneMovie, base)).error).toBeNull();
    expect((await rate(userA, doneMovie, { ...base, suspense: 2, plot_twist: 1 })).error).toBeNull();
  });

  it.each<Record<string, number>>([
    { fotografia: 5, musica: 4 },
    { fotografia: 5, musica: 4, atores: 6 },
    { fotografia: 5, musica: 4, atores: 3, nota: 4 },
    { fotografia: 5, musica: 4, atores: 3, comida: 4 },
  ])("rejeita critérios %o", async (criteria) => {
    const { error } = await rate(userB, doneMovie, criteria);
    expect(error?.message).toContain("invalid_criteria");
  });

  it("filme quero assistir não pode ser avaliado", async () => {
    const { error } = await rate(userA, wantMovie, { nota: 4 });
    expect(error?.message).toContain("item_not_done");
  });

  it("restaurante não aceita {nota}", async () => {
    const { error } = await rate(userA, restaurant, { nota: 4 });
    expect(error?.message).toContain("invalid_criteria");
  });

  it("nota às cegas vale para filme", async () => {
    const before = await userB.client.from("ratings").select("author_id").eq("item_id", doneMovie);
    expect(before.data).toEqual([]);
    expect((await rate(userB, doneMovie, { nota: 5 })).error).toBeNull();
    const after = await userB.client.from("ratings").select("author_id").eq("item_id", doneMovie);
    expect(after.data).toHaveLength(2);
  });
});
