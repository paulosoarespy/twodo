"use client";

import { useCallback, useRef, useState, type PointerEvent } from "react";

export type Decision = "like" | "pass";

/** Limites do gesto (Figma 68:442). */
export const SWIPE = { distance: 100, velocity: 0.11, stamp: 40, maxRotation: 12 } as const;

/** Decide pela distância ou pela velocidade; arraste mais vertical que horizontal é rolagem. */
export function decideSwipe({ dx, dy, velocityX }: { dx: number; dy: number; velocityX: number }): Decision | null {
  if (Math.abs(dy) > Math.abs(dx)) return null;
  if (dx > SWIPE.distance || velocityX > SWIPE.velocity) return "like";
  if (dx < -SWIPE.distance || velocityX < -SWIPE.velocity) return "pass";
  return null;
}

export type SwipePhase = "idle" | "dragging" | "leaving" | "returning";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Arrastar com Pointer Events. Decide uma vez por card; `reset` libera para o próximo. */
export function useSwipe({ onDecide, disabled }: { onDecide: (d: Decision) => void; disabled: boolean }) {
  const [dx, setDx] = useState(0);
  const [phase, setPhase] = useState<SwipePhase>("idle");
  const start = useRef<{ x: number; y: number } | null>(null);
  const last = useRef({ x: 0, t: 0, v: 0 });
  const decided = useRef(false);

  const reset = useCallback(() => {
    decided.current = false;
    start.current = null;
    setDx(0);
    setPhase("idle");
  }, []);

  const bind = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (disabled || decided.current) return;
      start.current = { x: e.clientX, y: e.clientY };
      last.current = { x: e.clientX, t: e.timeStamp, v: 0 };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (!start.current || decided.current) return;
      const mx = e.clientX - start.current.x;
      const my = e.clientY - start.current.y;
      const dt = e.timeStamp - last.current.t;
      if (dt > 0) last.current = { x: e.clientX, t: e.timeStamp, v: (e.clientX - last.current.x) / dt };
      else last.current.x = e.clientX;
      // Rolagem vertical: o card não se mexe (o navegador rola com touch-action: pan-y).
      if (Math.abs(my) > Math.abs(mx)) {
        setDx(0);
        return;
      }
      setDx(mx);
      setPhase("dragging");
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      if (!start.current || decided.current) return;
      const d = decideSwipe({
        dx: e.clientX - start.current.x,
        dy: e.clientY - start.current.y,
        velocityX: last.current.v,
      });
      start.current = null;
      if (d) {
        decided.current = true;
        setPhase("leaving");
        onDecide(d);
      } else {
        setDx(0);
        setPhase("returning");
      }
    },
    onPointerCancel() {
      if (decided.current) return;
      start.current = null;
      setDx(0);
      setPhase("returning");
    },
  };

  const rotation = clamp(dx / 10, -SWIPE.maxRotation, SWIPE.maxRotation);
  const stamp: Decision | null = Math.abs(dx) >= SWIPE.stamp ? (dx > 0 ? "like" : "pass") : null;
  return { bind, dx, rotation, stamp, phase, reset };
}
