import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceId: string;
let wantId: string;
let doneId: string;

const base = { ambiente: 4, comida: 5, atendimento: 3 };

async function visit(user: TestUser, itemId: string) {
  const { error } = await user.client
    .from("entries")
    .insert({ item_id: itemId, space_id: spaceId });
  if (error) throw error;
}

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data } = await userA.client.rpc("create_space", {});
  spaceId = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  await userC.client.rpc("create_space", {});

  const insert = async (title: string) =>
    (
      await userA.client
        .from("items")
        .insert({ space_id: spaceId, kind: "restaurant", source: "manual", title })
        .select("id")
        .single()
    ).data!.id;
  wantId = await insert("Ainda não fomos");
  doneId = await insert("Já fomos");
  await visit(userA, doneId);
});

afterAll(cleanup);

const rate = (user: TestUser, itemId: string, criteria: Record<string, number>) =>
  user.client
    .from("ratings")
    .upsert({ item_id: itemId, space_id: spaceId, criteria }, { onConflict: "item_id,author_id" })
    .select();

describe("ratings", () => {
  it("item want não pode ser avaliado", async () => {
    const { error } = await rate(userA, wantId, base);
    expect(error?.message).toContain("item_not_done");
  });

  it("item done com 1 visita aceita os três critérios", async () => {
    const { data, error } = await rate(userA, doneId, base);
    expect(error).toBeNull();
    expect(data![0].author_id).toBe(userA.id);
  });

  it("consistência bloqueada antes de 3 visitas e liberada depois", async () => {
    const locked = await rate(userA, doneId, { ...base, consistencia: 4 });
    expect(locked.error?.message).toContain("consistency_locked");
    await visit(userA, doneId);
    await visit(userB, doneId);
    const ok = await rate(userA, doneId, { ...base, consistencia: 4 });
    expect(ok.error).toBeNull();
  });

  it("recusa nota fora de 1–5, não inteira, chave extra ou critério faltando", async () => {
    for (const criteria of [
      { ...base, comida: 6 },
      { ...base, comida: 2.5 },
      { ...base, preco: 3 },
      { ambiente: 4, comida: 5 },
    ]) {
      const { error } = await rate(userA, doneId, criteria);
      expect(error, JSON.stringify(criteria)).not.toBeNull();
    }
  });

  it("user_b vê a avaliação de user_a (depois de avaliar) mas não altera", async () => {
    await rate(userB, doneId, base);
    const { data } = await userB.client.from("ratings").select("author_id").eq("item_id", doneId);
    expect(data?.map((r) => r.author_id)).toContain(userA.id);
    const { data: updated } = await userB.client
      .from("ratings")
      .update({ criteria: { ambiente: 1, comida: 1, atendimento: 1 } })
      .eq("item_id", doneId)
      .eq("author_id", userA.id)
      .select();
    expect(updated).toEqual([]);
  });

  it("avaliar de novo substitui (uma linha por autor)", async () => {
    await rate(userA, doneId, { ambiente: 2, comida: 2, atendimento: 2 });
    const { data } = await userA.client
      .from("ratings")
      .select("criteria")
      .eq("item_id", doneId)
      .eq("author_id", userA.id);
    expect(data).toHaveLength(1);
    expect(data![0].criteria).toEqual({ ambiente: 2, comida: 2, atendimento: 2 });
  });

  it("user_c (outro espaço) não vê nada", async () => {
    const { data } = await userC.client.from("ratings").select("id").eq("item_id", doneId);
    expect(data).toEqual([]);
  });
});

describe("nota às cegas", () => {
  let itemId: string;
  beforeAll(async () => {
    itemId = (
      await userA.client
        .from("items")
        .insert({ space_id: spaceId, kind: "restaurant", source: "manual", title: "Às cegas" })
        .select("id")
        .single()
    ).data!.id;
    await visit(userA, itemId);
    await rate(userB, itemId, base);
  });

  const visible = async () =>
    (await userA.client.from("ratings").select("author_id").eq("item_id", itemId)).data ?? [];

  it("user_b avalia; user_a não vê a avaliação de user_b", async () => {
    expect(await visible()).toEqual([]);
  });

  it("user_a vê que user_b avaliou", async () => {
    const { data, error } = await userA.client.rpc("rating_authors", { p_item_id: itemId });
    expect(error).toBeNull();
    expect(data).toEqual([userB.id]);
  });

  it("depois de avaliar, user_a vê as duas", async () => {
    await rate(userA, itemId, base);
    expect(await visible()).toHaveLength(2);
  });

  it("apagar a própria avaliação esconde de novo", async () => {
    await userA.client.from("ratings").delete().eq("item_id", itemId).eq("author_id", userA.id);
    expect(await visible()).toEqual([]);
  });

  it("user_c (outro espaço) não vê autores", async () => {
    const { data } = await userC.client.rpc("rating_authors", { p_item_id: itemId });
    expect(data ?? []).toEqual([]);
  });
});
