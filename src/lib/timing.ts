/** Mede `fn` e, com `PERF_LOG=1`, loga `[perf] <label> <ms>ms`. Sem a variável, só executa. */
export async function timed<T>(label: string, fn: () => Promise<T>): Promise<T> {
  if (process.env.PERF_LOG !== "1") return fn();
  const start = performance.now();
  try {
    return await fn();
  } finally {
    console.log(`[perf] ${label} ${(performance.now() - start).toFixed(1)}ms`);
  }
}
