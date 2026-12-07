import { describe, expect, it } from "vitest";
import { experienceSchema, onboardingSchema } from "./validation";

const valid = { display_name: "user_a", shape: "hexagono", color: "#2563EB" };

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

  it("rejeita forma fora da lista", () => {
    expect(onboardingSchema.safeParse({ ...valid, shape: "estrela" }).success).toBe(false);
  });

  it("rejeita cor fora da paleta, inclusive as cores antigas", () => {
    expect(onboardingSchema.safeParse({ ...valid, color: "#123456" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, color: "#2563EC" }).success).toBe(false);
    expect(onboardingSchema.safeParse({ ...valid, color: "#F5B400" }).success).toBe(true);
  });

});

import { manualMovieSchema } from "./validation";

describe("manualMovieSchema", () => {
  it("exige título", () => {
    expect(manualMovieSchema.safeParse({ title: " ", year: "" }).success).toBe(false);
  });
  it("rejeita ano 1800 e aceita vazio", () => {
    expect(manualMovieSchema.safeParse({ title: "Filme", year: "1800" }).success).toBe(false);
    expect(manualMovieSchema.safeParse({ title: "Filme", year: "" }).data?.year).toBeNull();
  });
});

describe("experienceSchema", () => {
  const msg = (v: Record<string, string>) => experienceSchema.safeParse(v).error?.issues[0].message;
  it("título obrigatório e até 120", () => {
    expect(msg({ title: "  " })).toBe("Dê um nome à experiência.");
    expect(experienceSchema.safeParse({ title: "a".repeat(121) }).success).toBe(false);
  });
  it("link só http(s)", () => {
    expect(msg({ title: "x", link: "javascript:alert(1)" })).toBe("Link inválido.");
    expect(experienceSchema.parse({ title: "x", link: "https://exemplo.com" }).link).toBe("https://exemplo.com");
  });
  it("local e link vazios viram null", () => {
    expect(experienceSchema.parse({ title: "x", place: "", link: "" })).toEqual({ title: "x", place: null, link: null });
  });
});
