import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/actions/items", () => ({ addManualRestaurant: vi.fn() }));

import { ManualForm } from "./manual-form";
import { manualRestaurantSchema } from "@/lib/validation";

describe("ManualForm", () => {
  it("tem o campo opcional de nota do Google", () => {
    render(<ManualForm />);
    expect(screen.getByLabelText("Nota do Google (opcional)")).toBeInTheDocument();
  });
});

describe("manualRestaurantSchema google_rating", () => {
  it("aceita vírgula", () => {
    const r = manualRestaurantSchema.parse({ title: "Cantina", google_rating: "4,5" });
    expect(r.google_rating).toBe(4.5);
  });
  it("vazio vira null", () => {
    expect(manualRestaurantSchema.parse({ title: "Cantina", google_rating: "" }).google_rating).toBeNull();
  });
  it("6 mostra a mensagem exata", () => {
    const r = manualRestaurantSchema.safeParse({ title: "Cantina", google_rating: "6" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("Use uma nota de 0 a 5, com até 1 casa decimal");
  });
});
