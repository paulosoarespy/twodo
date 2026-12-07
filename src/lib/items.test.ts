import { describe, expect, it } from "vitest";
import { itemErrorMessage } from "./items";
import { manualRestaurantSchema } from "./validation";

describe("itemErrorMessage", () => {
  it("duplicado → mensagem amigável", () => {
    expect(itemErrorMessage({ code: "23505", message: "dup" })).toBe(
      "Esse restaurante já está na lista",
    );
  });
  it("outro erro → genérico", () => {
    expect(itemErrorMessage({ message: "x" })).toBe("Algo deu errado. Tente de novo.");
  });
});

describe("manualRestaurantSchema", () => {
  it("rejeita nome vazio e longo demais", () => {
    expect(manualRestaurantSchema.safeParse({ title: "   " }).success).toBe(false);
    expect(manualRestaurantSchema.safeParse({ title: "x".repeat(121) }).success).toBe(false);
  });
  it("aceita nome com endereço e categoria opcionais", () => {
    const r = manualRestaurantSchema.safeParse({ title: " Cantina ", address: "", category: "" });
    expect(r.success).toBe(true);
    expect(r.data?.title).toBe("Cantina");
  });
});
