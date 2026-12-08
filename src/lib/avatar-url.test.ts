import { describe, expect, it } from "vitest";
import { isAllowedAvatarUrl, ownAvatarPath } from "@/lib/avatar-url";

const base = "https://proj.supabase.co";
const uid = "11111111-1111-1111-1111-111111111111";

describe("isAllowedAvatarUrl", () => {
  it("aceita a própria foto no bucket avatars, com versão", () => {
    expect(isAllowedAvatarUrl(`${base}/storage/v1/object/public/avatars/${uid}/avatar.webp?v=1`, uid, base)).toBe(true);
  });
  it("recusa a pasta de outra pessoa", () => {
    expect(isAllowedAvatarUrl(`${base}/storage/v1/object/public/avatars/outro/avatar.webp`, uid, base)).toBe(false);
  });
  it("aceita a foto do Google em https", () => {
    expect(isAllowedAvatarUrl("https://lh3.googleusercontent.com/a/abc=s96-c", uid, base)).toBe(true);
  });
  it("recusa http, outros hosts e lixo", () => {
    expect(isAllowedAvatarUrl("http://lh3.googleusercontent.com/a/x", uid, base)).toBe(false);
    expect(isAllowedAvatarUrl("https://evil.test/a.png", uid, base)).toBe(false);
    expect(isAllowedAvatarUrl("javascript:alert(1)", uid, base)).toBe(false);
  });
  it("ownAvatarPath é a pasta do usuário", () => {
    expect(ownAvatarPath(uid)).toBe(`${uid}/avatar.webp`);
  });
});
