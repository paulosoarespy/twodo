import { useEffect, useSyncExternalStore } from "react";

/** Intervalo mínimo entre duas consultas. */
export const CHECK_INTERVAL_MS = 60_000;

let available = false;
let lastCheck = -Infinity;
const listeners = new Set<() => void>();

/** Consulta a versão publicada. Sem rede, mantém o estado e tenta de novo na próxima vez. */
export async function checkForUpdate(): Promise<void> {
  const current = process.env.APP_VERSION;
  if (!current || available || Date.now() - lastCheck < CHECK_INTERVAL_MS) return;
  lastCheck = Date.now();
  try {
    const res = await fetch("/api/version", { cache: "no-store" });
    if (!res.ok) return;
    const { version } = (await res.json()) as { version?: string };
    if (!version || version === current) return;
    available = true;
    listeners.forEach((notify) => notify());
  } catch {
    lastCheck = -Infinity;
  }
}

function onVisible() {
  if (document.visibilityState === "visible") void checkForUpdate();
}

function subscribe(notify: () => void) {
  // O iPhone retoma o app da memória, sem recarregar: a consulta acontece na volta ao app.
  if (listeners.size === 0) document.addEventListener("visibilitychange", onVisible);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) document.removeEventListener("visibilitychange", onVisible);
  };
}

/** `true` quando há uma versão mais nova publicada do que a aberta. */
export function useUpdateAvailable(): boolean {
  useEffect(() => void checkForUpdate(), []);
  return useSyncExternalStore(
    subscribe,
    () => available,
    () => false,
  );
}
