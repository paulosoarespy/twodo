import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlacePlaceholder } from "./place-placeholder";

describe("PlacePlaceholder", () => {
  it("é decorativo e usa o fundo muted", () => {
    render(<PlacePlaceholder className="size-16" />);
    const el = screen.getByTestId("place-placeholder");
    expect(el).toHaveAttribute("aria-hidden", "true");
    expect(el.className).toContain("bg-muted");
    expect(el.className).toContain("size-16");
    expect(el.querySelector("svg")).not.toBeNull();
  });
});
