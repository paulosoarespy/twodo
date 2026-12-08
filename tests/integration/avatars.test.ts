import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, cleanup, createTestUser, type TestUser } from "./helpers";

let userA: TestUser;
let userB: TestUser;
const file = () => new Blob([new Uint8Array([1, 2, 3])], { type: "image/webp" });

beforeAll(async () => {
  userA = await createTestUser("user_a");
  userB = await createTestUser("user_b");
});

afterAll(async () => {
  await admin.storage.from("avatars").remove([`${userA.id}/avatar.webp`, `${userB.id}/avatar.webp`]);
  await cleanup();
});

describe("bucket avatars", () => {
  it("user_a sobe e troca a própria foto", async () => {
    const path = `${userA.id}/avatar.webp`;
    expect((await userA.client.storage.from("avatars").upload(path, file())).error).toBeNull();
    expect((await userA.client.storage.from("avatars").upload(path, file(), { upsert: true })).error).toBeNull();
  });

  it("user_b não escreve na pasta de user_a", async () => {
    const { error } = await userB.client.storage
      .from("avatars")
      .upload(`${userA.id}/avatar.webp`, file(), { upsert: true });
    expect(error).not.toBeNull();
  });

  it("avatar_kind só aceita shape ou photo e a url tem de ser https", async () => {
    const bad = await userA.client.from("profiles").update({ avatar_kind: "gif" }).eq("id", userA.id);
    expect(bad.error).not.toBeNull();
    const http = await userA.client.from("profiles").update({ avatar_url: "http://x" }).eq("id", userA.id);
    expect(http.error).not.toBeNull();
  });
});
