import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let spaceId: string;
let itemB: string;

/** Mesma sequência da ação deleteAccount: leave_space sem cópia e depois deleteUser. */
async function deleteAccount(u: TestUser) {
  const { error } = await admin.rpc("leave_space", { p_user: u.id, p_copy: false });
  if (error) throw error;
  const { error: e2 } = await admin.auth.admin.deleteUser(u.id);
  if (e2) throw e2;
}

beforeEach(async () => {
  await cleanup();
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  const { data: space } = await userA.client.rpc("create_space", {});
  spaceId = space!.id;
  await userB.client.rpc("join_space", { p_code: space!.invite_code });
  const { data } = await userB.client
    .from("items")
    .insert({ space_id: spaceId, kind: "movie", source: "manual", title: "Filme B" })
    .select("id")
    .single();
  itemB = data!.id;
  await userB.client.from("entries").insert({ item_id: itemB, space_id: spaceId, note: "ok" });
  await userB.client.from("ratings").insert({ item_id: itemB, space_id: spaceId, criteria: { nota: 5 } });
});
afterAll(cleanup);

describe("apagar conta", () => {
  it("o que user_b criou fica no espaço com autor nulo", async () => {
    await deleteAccount(userB);
    const { data: item } = await admin.from("items").select("created_by").eq("id", itemB).single();
    expect(item!.created_by).toBeNull();
    const { data: entries } = await admin.from("entries").select("author_id").eq("item_id", itemB);
    expect(entries).toEqual([{ author_id: null }]);
    const { data: ratings } = await admin.from("ratings").select("author_id, criteria").eq("item_id", itemB);
    expect(ratings).toEqual([{ author_id: null, criteria: { nota: 5 } }]);
  });

  it("dona apagada: o espaço continua e passa para user_b", async () => {
    await deleteAccount(userA);
    const { data } = await admin.from("spaces").select("created_by").eq("id", spaceId).single();
    expect(data!.created_by).toBe(userB.id);
    const { count } = await admin.from("items").select("*", { count: "exact", head: true }).eq("space_id", spaceId);
    expect(count).toBe(1);
  });

  it("sozinho no espaço: o espaço é apagado junto", async () => {
    await deleteAccount(userB);
    await deleteAccount(userA);
    const { data } = await admin.from("spaces").select("id").eq("id", spaceId);
    expect(data).toEqual([]);
  });
});
