import { afterEach, describe, expect, it, vi } from "vitest";
import { timed } from "./timing";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("timed", () => {
  it("devolve o valor de fn", async () => {
    expect(await timed("x", async () => 42)).toBe(42);
  });

  it("loga com PERF_LOG=1", async () => {
    vi.stubEnv("PERF_LOG", "1");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await timed("x", async () => 1);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^\[perf\] x \d+(\.\d+)?ms$/));
  });

  it("não loga sem a variável", async () => {
    vi.stubEnv("PERF_LOG", "");
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await timed("x", async () => 1);
    expect(log).not.toHaveBeenCalled();
  });

  it("propaga o erro de fn", async () => {
    await expect(timed("x", async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
  });
});
