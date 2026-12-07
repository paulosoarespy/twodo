import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let spaceId: string;
let wantExp: string;
let doneExp: string;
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
  wantExp = await insert("experience", "Experiência para fazer");
  doneExp = await insert("experience", "Experiência feita");
  restaurant = await insert("restaurant", "Restaurante");
  for (const id of [doneExp, restaurant]) {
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

describe("nota de experiência", () => {
  it("registro leva a experiência para done", async () => {
    const { data } = await userA.client.from("items").select("status").eq("id", doneExp).single();
    expect(data!.status).toBe("done");
  });

  it("aceita {nota}", async () => {
    expect((await rate(userA, doneExp, { nota: 4 })).error).toBeNull();
  });

  it("rejeita critérios de restaurante", async () => {
    const { error } = await rate(userA, doneExp, { ambiente: 4, comida: 4, atendimento: 4 });
    expect(error?.message).toContain("invalid_criteria");
  });

  it("às cegas: user_b só vê a nota de user_a depois de avaliar", async () => {
    const before = await userB.client.from("ratings").select("author_id").eq("item_id", doneExp);
    expect(before.data).toEqual([]);
    expect((await rate(userB, doneExp, { nota: 5 })).error).toBeNull();
    const after = await userB.client.from("ratings").select("author_id").eq("item_id", doneExp);
    expect(after.data).toHaveLength(2);
  });

  it("quero fazer não pode ser avaliada", async () => {
    expect((await rate(userA, wantExp, { nota: 4 })).error?.message).toContain("item_not_done");
  });

  it("restaurante com {nota} é rejeitado", async () => {
    expect((await rate(userA, restaurant, { nota: 4 })).error?.message).toContain("invalid_criteria");
  });
});
