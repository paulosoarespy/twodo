import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemberAvatar } from "./member-avatar";

describe("MemberAvatar", () => {
  it("mostra a foto quando há foto", () => {
    render(<MemberAvatar shape="flor" color="#FF2FD0" photo="https://x.test/a.webp" title="user_a" />);
    expect(screen.getByRole("img", { name: "user_a" }).tagName).toBe("IMG");
  });
  it("cai na forma quando a foto falha", () => {
    render(<MemberAvatar shape="flor" color="#FF2FD0" photo="https://x.test/a.webp" title="user_a" />);
    fireEvent.error(screen.getByRole("img", { name: "user_a" }));
    expect(screen.getByRole("img", { name: "user_a" }).tagName.toLowerCase()).toBe("svg");
  });
  it("sem foto, é a forma", () => {
    render(<MemberAvatar shape="flor" color="#FF2FD0" title="user_a" />);
    expect(screen.getByRole("img", { name: "user_a" }).tagName.toLowerCase()).toBe("svg");
  });
});
