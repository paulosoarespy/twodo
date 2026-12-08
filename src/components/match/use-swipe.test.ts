import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { decideSwipe, useSwipe } from "./use-swipe";

describe("decideSwipe", () => {
  it.each([
    [{ dx: 120, dy: 10, velocityX: 0 }, "like"],
    [{ dx: -30, dy: 0, velocityX: -0.2 }, "pass"],
    [{ dx: 60, dy: 5, velocityX: 0.05 }, null],
    [{ dx: 10, dy: 80, velocityX: 0 }, null],
  ] as const)("%o → %s", (input, out) => {
    expect(decideSwipe(input)).toBe(out);
  });
});

const ev = (x: number, y: number) =>
  ({
    pointerId: 1,
    clientX: x,
    clientY: y,
    timeStamp: 0,
    currentTarget: { setPointerCapture: () => {}, releasePointerCapture: () => {} },
  }) as unknown as React.PointerEvent<HTMLElement>;

describe("useSwipe", () => {
  it("dois soltos decisivos seguidos chamam onDecide uma vez", () => {
    const onDecide = vi.fn();
    const { result } = renderHook(() => useSwipe({ onDecide, disabled: false }));
    act(() => result.current.bind.onPointerDown(ev(0, 0)));
    act(() => result.current.bind.onPointerMove(ev(150, 0)));
    act(() => result.current.bind.onPointerUp(ev(150, 0)));
    act(() => result.current.bind.onPointerUp(ev(150, 0)));
    expect(onDecide).toHaveBeenCalledTimes(1);
    expect(onDecide).toHaveBeenCalledWith("like");
  });

  it("arrastar na vertical não decide", () => {
    const onDecide = vi.fn();
    const { result } = renderHook(() => useSwipe({ onDecide, disabled: false }));
    act(() => result.current.bind.onPointerDown(ev(0, 0)));
    act(() => result.current.bind.onPointerMove(ev(10, 80)));
    act(() => result.current.bind.onPointerUp(ev(10, 80)));
    expect(onDecide).not.toHaveBeenCalled();
  });
});
