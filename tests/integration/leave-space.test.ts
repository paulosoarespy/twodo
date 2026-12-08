import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let spaceId: string;
let itemA: string;
let itemB: string;

/** user_a (dona) e user_b no mesmo espaço; cada um com um filme feito, visita e nota no item do outro. */
async function setup() {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  const { data: space } = await userA.client.rpc("create_space", {});
  spaceId = space!.id;
  await userB.client.rpc("join_space", { p_code: space!.invite_code });

  const mk = async (u: TestUser, title: string) => {
    const { data, error } = await u.client
      .from("items")
      .insert({ space_id: spaceId, kind: "movie", source: "manual", title })
      .select("id")
      .single();
    if (error) throw error;
    return data!.id;
  };
  itemA = await mk(userA, "Filme A");
  itemB = await mk(userB, "Filme B");
  for (const [u, item] of [
    [userA, itemA],
    [userA, itemB],
    [userB, itemA],
    [userB, itemB],
  ] as const) {
    await u.client.from("entries").insert({ item_id: item, space_id: spaceId, note: "ok" });
    await u.client.from("ratings").insert({ item_id: item, space_id: spaceId, criteria: { nota: 4 } });
  }
  const { data: trip } = await userB.client
    .from("trips")
    .insert({ space_id: spaceId, destination: "Praia", savings_goal_cents: 1000 })
    .select("id")
    .single();
  await userB.client.from("trip_contributions").insert({ trip_id: trip!.id, space_id: spaceId, amount_cents: 300 });
}

async function countIn(space: string) {
  const [items, entries, ratings, trips] = await Promise.all(
    (["items", "entries", "ratings", "trips"] as const).map((t) =>
      admin.from(t).select("*", { count: "exact", head: true }).eq("space_id", space),
    ),
  );
  return { items: items.count, entries: entries.count, ratings: ratings.count, trips: trips.count };
}

beforeEach(async () => {
  await cleanup();
  await setup();
});
afterAll(cleanup);

describe("leave_space", () => {
  it("user_b sai: o espaço original fica intacto e o novo tem só o que é de user_b", async () => {
    const before = await countIn(spaceId);
    const { data, error } = await userB.client.rpc("leave_space", { p_user: userB.id });
    expect(error).toBeNull();
    const newSpace = data![0].new_space_id;

    expect(await countIn(spaceId)).toEqual(before);
    expect(await countIn(newSpace)).toEqual({ items: 1, entries: 1, ratings: 1, trips: 1 });

    const { data: items } = await admin.from("items").select("title, created_by").eq("space_id", newSpace);
    expect(items).toEqual([{ title: "Filme B", created_by: userB.id }]);
    const { data: c } = await admin.from("trip_contributions").select("amount_cents").eq("space_id", newSpace);
    expect(c).toEqual([{ amount_cents: 300 }]);

    const { data: members } = await admin.from("space_members").select("space_id").eq("user_id", userB.id);
    expect(members).toEqual([{ space_id: newSpace }]);
  });

  it("user_b não remove user_a", async () => {
    const { error } = await userB.client.rpc("leave_space", { p_user: userA.id });
    expect(error?.message).toContain("forbidden");
  });

  it("ninguém chama sem cópia pelo client", async () => {
    const { error } = await userB.client.rpc("leave_space", { p_user: userB.id, p_copy: false });
    expect(error?.message).toContain("forbidden");
  });

  it("user_a (dona) remove user_b: mesmo resultado da saída e código novo", async () => {
    const { data: old } = await admin.from("spaces").select("invite_code").eq("id", spaceId).single();
    const { data, error } = await userA.client.rpc("leave_space", { p_user: userB.id });
    expect(error).toBeNull();
    expect(await countIn(data![0].new_space_id)).toEqual({ items: 1, entries: 1, ratings: 1, trips: 1 });
    const { data: now } = await admin.from("spaces").select("invite_code").eq("id", spaceId).single();
    expect(now!.invite_code).not.toBe(old!.invite_code);
  });

  it("user_a (dona) sai: user_b vira dona", async () => {
    const { error } = await userA.client.rpc("leave_space", { p_user: userA.id });
    expect(error).toBeNull();
    const { data } = await admin.from("spaces").select("created_by").eq("id", spaceId).single();
    expect(data!.created_by).toBe(userB.id);
  });

  it("sozinho no espaço não sai", async () => {
    await userA.client.rpc("leave_space", { p_user: userB.id });
    const { error } = await userA.client.rpc("leave_space", { p_user: userA.id });
    expect(error?.message).toContain("alone_in_space");
  });
});
