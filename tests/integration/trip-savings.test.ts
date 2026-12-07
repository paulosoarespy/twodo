import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let spaceA: string;
let tripId: string;

const contribute = (user: TestUser, extra: Record<string, unknown> = {}) =>
  user.client
    .from("trip_contributions")
    .insert({ trip_id: tripId, space_id: spaceA, amount_cents: 5000, ...extra })
    .select("id")
    .single();

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
  const { data } = await userA.client.rpc("create_space", {});
  spaceA = data!.id;
  await userB.client.rpc("join_space", { p_code: data!.invite_code });
  await userC.client.rpc("create_space", {});
  tripId = (
    await userA.client
      .from("trips")
      .insert({ space_id: spaceA, destination: "Destino", savings_goal_cents: 100000 })
      .select("id")
      .single()
  ).data!.id;
});

afterAll(cleanup);

describe("meta de economia", () => {
  it("meta zero é recusada", async () => {
    const { error } = await userA.client.from("trips").update({ savings_goal_cents: 0 }).eq("id", tripId);
    expect(error).not.toBeNull();
  });

  it("aporte de um membro aparece para o outro, com autor e espaço da viagem", async () => {
    const { data, error } = await contribute(userA);
    expect(error).toBeNull();
    const { data: seen } = await userB.client
      .from("trip_contributions")
      .select("id, author_id, space_id")
      .eq("id", data!.id)
      .single();
    expect(seen).toMatchObject({ author_id: userA.id, space_id: spaceA });
  });

  it("só o autor apaga o próprio aporte", async () => {
    const { data } = await contribute(userA);
    await userB.client.from("trip_contributions").delete().eq("id", data!.id);
    const { data: still } = await userA.client.from("trip_contributions").select("id").eq("id", data!.id);
    expect(still).toHaveLength(1);
    await userA.client.from("trip_contributions").delete().eq("id", data!.id);
    const { data: gone } = await userA.client.from("trip_contributions").select("id").eq("id", data!.id);
    expect(gone).toHaveLength(0);
  });

  it("aporte em nome de outro membro é recusado", async () => {
    const { error } = await contribute(userB, { author_id: userA.id });
    expect(error).not.toBeNull();
  });

  it("quem é de fora não vê nem insere", async () => {
    const { data } = await userC.client.from("trip_contributions").select("id").eq("trip_id", tripId);
    expect(data).toHaveLength(0);
    const { error } = await contribute(userC);
    expect(error).not.toBeNull();
  });

  it("valor zero dá erro de check", async () => {
    const { error } = await contribute(userA, { amount_cents: 0 });
    expect(error).not.toBeNull();
  });

  it("apagar a viagem apaga os aportes", async () => {
    const { data: t } = await userA.client
      .from("trips")
      .insert({ space_id: spaceA, destination: "Outra" })
      .select("id")
      .single();
    const { data: c } = await userA.client
      .from("trip_contributions")
      .insert({ trip_id: t!.id, space_id: spaceA, amount_cents: 100 })
      .select("id")
      .single();
    await userA.client.from("trips").delete().eq("id", t!.id);
    const { data } = await userA.client.from("trip_contributions").select("id").eq("id", c!.id);
    expect(data).toHaveLength(0);
  });
});
