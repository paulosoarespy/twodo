import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoupleBackdrop } from "./couple-backdrop";

describe("CoupleBackdrop", () => {
  it("com confete, desenha 34 peças escondidas do leitor de tela", () => {
    const { container } = render(
      <CoupleBackdrop a="#12B76A" b="#FF7A1A" confetti>
        <p>oi</p>
      </CoupleBackdrop>,
    );
    const pieces = container.querySelectorAll("[data-confetti]");
    expect(pieces).toHaveLength(34);
    pieces.forEach((p) => expect(p.closest('[aria-hidden="true"]')).not.toBeNull());
  });
});
