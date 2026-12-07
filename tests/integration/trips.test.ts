import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceA: string;
let spaceC: string;
let restaurant: string;
let experience: string;
let movie: string;
let foreignItem: string;

const item = async (user: TestUser, space: string, kind: string) =>
  (
    await user.client
      .from("items")
      .insert({ space_id: space, kind, source: "manual", title: kind })
      .select("id")
      .single()
  ).data!.id;

const trip = async (user: TestUser, space: string, extra: Record<string, unknown> = {}) =>
  user.client
    .from("trips")
    .insert({ space_id: space, destination: "Destino", ...extra })
    .select("id")
    .single();

const link = (user: TestUser, tripId: string, itemId: string, space: string) =>
  user.client.from("trip_items").insert({ trip_id: tripId, item_id: itemId, space_id: space });

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data } = await userA.client.rpc("create_space", {});
  spaceA = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  spaceC = (await userC.client.rpc("create_space", {})).data!.id;
  restaurant = await item(userA, spaceA, "restaurant");
  experience = await item(userA, spaceA, "experience");
  movie = await item(userA, spaceA, "movie");
  foreignItem = await item(userC, spaceC, "restaurant");
});

afterAll(cleanup);

describe("viagens", () => {
  it("membros veem e editam; quem é de fora não vê", async () => {
    const { data, error } = await trip(userA, spaceA, { start_date: "2026-12-20", end_date: "2026-12-27" });
    expect(error).toBeNull();
    const id = data!.id;
    const upd = await userB.client.from("trips").update({ notes: "levar protetor" }).eq("id", id).select();
    expect(upd.data).toHaveLength(1);
    const outsider = await userC.client.from("trips").select("id").eq("id", id);
    expect(outsider.data).toEqual([]);
  });

  it("liga restaurante e experiência; filme é recusado", async () => {
    const id = (await trip(userA, spaceA)).data!.id;
    expect((await link(userA, id, restaurant, spaceA)).error).toBeNull();
    expect((await link(userB, id, experience, spaceA)).error).toBeNull();
    expect((await link(userA, id, movie, spaceA)).error?.message).toContain("invalid_trip_item");
  });

  it("quem é de fora não liga item à viagem do espaço", async () => {
    const id = (await trip(userA, spaceA)).data!.id;
    expect((await link(userC, id, foreignItem, spaceC)).error).not.toBeNull();
    const rows = await userA.client.from("trip_items").select("item_id").eq("trip_id", id);
    expect(rows.data).toEqual([]);
  });

  it("item de outro espaço é recusado", async () => {
    const id = (await trip(userA, spaceA)).data!.id;
    expect((await link(userA, id, foreignItem, spaceA)).error?.message).toContain("item_not_in_space");
  });

  it("quem é de fora recebe o mesmo erro para viagem existente e inexistente", async () => {
    const id = (await trip(userA, spaceA)).data!.id;
    const real = await link(userC, id, foreignItem, spaceC);
    const fake = await link(userC, "00000000-0000-4000-8000-000000000000", foreignItem, spaceC);
    expect(real.error?.message).toBe(fake.error?.message);
    expect(real.error?.message).toContain("item_not_in_space");
  });

  it("volta antes da ida é recusada", async () => {
    const { error } = await trip(userA, spaceA, { start_date: "2026-12-20", end_date: "2026-12-19" });
    expect(error).not.toBeNull();
  });

  it("apagar viagem mantém os itens; apagar item some com o vínculo", async () => {
    const id = (await trip(userA, spaceA)).data!.id;
    const temp = await item(userA, spaceA, "experience");
    await link(userA, id, restaurant, spaceA);
    await link(userA, id, temp, spaceA);
    await userA.client.from("items").delete().eq("id", temp);
    const left = await userA.client.from("trip_items").select("item_id").eq("trip_id", id);
    expect(left.data).toEqual([{ item_id: restaurant }]);
    await userA.client.from("trips").delete().eq("id", id);
    expect((await userA.client.from("trip_items").select("item_id").eq("trip_id", id)).data).toEqual([]);
    expect((await userA.client.from("items").select("id").eq("id", restaurant)).data).toHaveLength(1);
  });
});
