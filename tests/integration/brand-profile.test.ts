import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let inviteCode: string;

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  const { data } = await userA.client.rpc("create_space", {});
  inviteCode = data!.invite_code;
});

afterAll(cleanup);

describe("perfil da marca", () => {
  it("novo usuário começa com a forma hexágono", async () => {
    const { data } = await userA.client.from("profiles").select("shape").eq("id", userA.id).single();
    expect(data?.shape).toBe("hexagono");
  });

  it("forma fora da lista é rejeitada", async () => {
    const { error } = await userA.client
      .from("profiles")
      .update({ shape: "estrela" } as never)
      .eq("id", userA.id);
    expect(error).not.toBeNull();
  });

  it("aceita uma forma válida", async () => {
    const { error } = await userA.client.from("profiles").update({ shape: "flor" }).eq("id", userA.id);
    expect(error).toBeNull();
  });

  it("invite_preview devolve shape e não icon", async () => {
    const { data, error } = await userB.client.rpc("invite_preview", { p_code: inviteCode });
    expect(error).toBeNull();
    const row = (data as Record<string, unknown>[])[0];
    expect(row).toHaveProperty("shape", "flor");
    expect(row).not.toHaveProperty("icon");
  });
});
