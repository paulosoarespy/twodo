import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
});

afterAll(cleanup);

const fields = (name: string) => ({
  display_name: name,
  shape: "circulo",
  color: "#2563EB",
  onboarded_at: new Date().toISOString(),
});

describe("perfil que sumiu", () => {
  it("quem ficou sem linha em profiles recria o próprio perfil", async () => {
    await admin.from("profiles").delete().eq("id", userA.id);
    const { data, error } = await userA.client
      .from("profiles")
      .upsert({ id: userA.id, ...fields("user_a") }, { onConflict: "id" })
      .select("id")
      .maybeSingle();
    expect(error).toBeNull();
    expect(data?.id).toBe(userA.id);
  });

  it("não cria nem edita o perfil de outra pessoa", async () => {
    const before = (await admin.from("profiles").select("*").eq("id", userB.id).single()).data;
    const { data, error } = await userA.client
      .from("profiles")
      .upsert({ id: userB.id, ...fields("intruso") }, { onConflict: "id" })
      .select("id")
      .maybeSingle();
    expect(error ?? data).toBeTruthy();
    expect(data).toBeNull();
    const after = (await admin.from("profiles").select("*").eq("id", userB.id).single()).data;
    expect(after).toEqual(before);
  });
});
