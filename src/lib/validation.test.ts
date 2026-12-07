import { describe, expect, it } from "vitest";
import { ICONS, onboardingSchema } from "./validation";

const valid = { display_name: "user_a", icon: "🦊", color: "#2563EB" };

describe("onboardingSchema", () => {
  it("aceita um perfil válido e tira os espaços do nome", () => {
    const result = onboardingSchema.parse({ ...valid, display_name: "  user_a  " });
    expect(result.display_name).toBe("user_a");
  });

  it("rejeita nome vazio ou só com espaços", () => {
    expect(onboardingSchema.safeParse({ ...valid, display_name: "  " }).success).toBe(false);
  });

  it("rejeita nome com mais de 30 caracteres", () => {
    expect(onboardingSchema.safeParse({ ...valid, display_name: "a".repeat(31) }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, display_name: "a".repeat(30) }).success).toBe(true);
  });

  it("rejeita ícone fora da lista", () => {
    expect(onboardingSchema.safeParse({ ...valid, icon: "💀" }).success).toBe(false);
  });

  it("rejeita cor fora da paleta, inclusive as cores antigas", () => {
    expect(onboardingSchema.safeParse({ ...valid, color: "#123456" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, color: "#2563EC" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, color: "#F5B400" }).success).toBe(true);
  });

  it("tem os 12 ícones definidos", () => {
    expect(ICONS).toEqual(["🦊", "🐻", "🐼", "🐸", "🐙", "🦄", "🐝", "🌻", "🍕", "🎬", "✈️", "⭐"]);
  });
});
