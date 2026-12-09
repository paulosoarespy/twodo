import { describe, expect, it } from "vitest";
import { remoteImageProps, tmdbSized } from "./tmdb-image";

const SRC = "https://image.tmdb.org/t/p/w342/abc.jpg";

describe("tmdbSized", () => {
  it("pede o menor tamanho do TMDB que cobre 2x a largura em CSS, com teto em w780", () => {
    expect(tmdbSized(SRC, 64)).toBe("https://image.tmdb.org/t/p/w154/abc.jpg"); // 128
    expect(tmdbSized(SRC, 72)).toBe("https://image.tmdb.org/t/p/w154/abc.jpg"); // 144
    expect(tmdbSized(SRC, 140)).toBe("https://image.tmdb.org/t/p/w342/abc.jpg"); // 280
    expect(tmdbSized(SRC, 236)).toBe("https://image.tmdb.org/t/p/w500/abc.jpg"); // 472
    expect(tmdbSized(SRC, 448)).toBe("https://image.tmdb.org/t/p/w780/abc.jpg"); // 896 → teto
  });
  it("nunca pede o original", () => {
    expect(tmdbSized("https://image.tmdb.org/t/p/original/abc.jpg", 2000)).toBe("https://image.tmdb.org/t/p/w780/abc.jpg");
  });
});

describe("remoteImageProps", () => {
  it("TMDB: URL já no tamanho certo, sem o otimizador", () => {
    expect(remoteImageProps(SRC, 140)).toEqual({ src: "https://image.tmdb.org/t/p/w342/abc.jpg", unoptimized: true });
  });
  it("outras origens ficam como estão", () => {
    expect(remoteImageProps("https://x.supabase.co/a.jpg", 140)).toEqual({});
    expect(remoteImageProps(null, 140)).toEqual({});
  });
  it("só devolve dados serializáveis (vai de Server Component para o next/image, que é de cliente)", () => {
    for (const v of Object.values(remoteImageProps(SRC, 140))) expect(typeof v).not.toBe("function");
  });
});
