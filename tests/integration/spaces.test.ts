import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
let userC: TestUser;
let code: string;

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
  userC = await createTestUser("user_c");
});

afterAll(cleanup);

describe("profiles", () => {
  it("cria um profile vazio para cada usuário novo", async () => {
    const { data, error } = await userA.client
      .from("profiles")
      .select("id, onboarded_at")
      .eq("id", userA.id)
      .single();
    expect(error).toBeNull();
    expect(data?.onboarded_at).toBeNull();
  });
});

describe("espaços e convite", () => {
  it("user_a cria um espaço com nome padrão e código de 6 caracteres", async () => {
    const { data, error } = await userA.client.rpc("create_space", {});
    expect(error).toBeNull();
    expect(data?.name).toBe("Nosso espaço");
    expect(data?.invite_code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    code = data!.invite_code;
  });

  it("user_a não cria um segundo espaço", async () => {
    const { error } = await userA.client.rpc("create_space", {});
    expect(error?.message).toContain("already_member");
  });

  it("user_b entra com o código em minúsculas e com espaços", async () => {
    const { data, error } = await userB.client.rpc("join_space", {
      p_code: ` ${code.toLowerCase()} `,
    });
    expect(error).toBeNull();
    expect(data?.invite_code).toBe(code);
  });

  it("user_c não entra num espaço completo", async () => {
    const { error } = await userC.client.rpc("join_space", { p_code: code });
    expect(error?.message).toContain("space_full");
  });

  it("código inexistente dá invite_not_found", async () => {
    const { error } = await userC.client.rpc("join_space", { p_code: "ZZZZZZ" });
    expect(error?.message).toContain("invite_not_found");
  });

  it("quem já tem espaço não entra em outro", async () => {
    const { data: other } = await userC.client.rpc("create_space", {});
    const { error } = await userB.client.rpc("join_space", { p_code: other!.invite_code });
    expect(error?.message).toContain("already_member");
  });
});

describe("RLS", () => {
  it("user_c não vê o espaço nem os membros de user_a", async () => {
    const spaces = await userC.client.from("spaces").select("id").eq("invite_code", code);
    const members = await userC.client
      .from("space_members")
      .select("user_id")
      .in("user_id", [userA.id, userB.id]);
    expect(spaces.data).toEqual([]);
    expect(members.data).toEqual([]);
  });

  it("user_b vê o profile de user_a; user_c não", async () => {
    const seenByB = await userB.client.from("profiles").select("id").eq("id", userA.id);
    const seenByC = await userC.client.from("profiles").select("id").eq("id", userA.id);
    expect(seenByB.data).toHaveLength(1);
    expect(seenByC.data).toEqual([]);
  });

  it("user_b não altera o profile de user_a", async () => {
    const { data } = await userB.client
      .from("profiles")
      .update({ display_name: "invasor" })
      .eq("id", userA.id)
      .select("id");
    expect(data ?? []).toEqual([]);
  });

  it("ninguém insere membro direto, sem passar pelas funções", async () => {
    const { data: space } = await userA.client.from("spaces").select("id").single();
    const { error } = await userC.client
      .from("space_members")
      .insert({ space_id: space!.id, user_id: userC.id });
    expect(error).not.toBeNull();
  });
});


describe("membros do espaço", () => {
  it("fetchMembers devolve os dois membros com perfil, na ordem de entrada", async () => {
    const { fetchMembers } = await import("@/lib/members");
    await userA.client
      .from("profiles")
      .update({ display_name: "user_a", shape: "flor", color: "#7C3AED" })
      .eq("id", userA.id);
    const { data: space } = await userB.client.from("spaces").select("id").single();
    const members = await fetchMembers(userB.client, space!.id);
    expect(members.map((m) => m.id)).toEqual([userA.id, userB.id]);
    expect(members[0].color).toBe("#7C3AED");
    expect(members[0].shape).toBe("flor");
  });
});
