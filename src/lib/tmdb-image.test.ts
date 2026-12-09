import { describe, expect, it } from "vitest";
import { tmdbLoader, remoteImageProps } from "./tmdb-image";

describe("tmdbLoader", () => {
  it("troca o tamanho do TMDB pelo mais próximo acima da largura pedida", () => {
    const src = "https://image.tmdb.org/t/p/w342/abc.jpg";
    expect(tmdbLoader({ src, width: 140 })).toBe("https://image.tmdb.org/t/p/w154/abc.jpg");
    expect(tmdbLoader({ src, width: 300 })).toBe("https://image.tmdb.org/t/p/w342/abc.jpg");
    expect(tmdbLoader({ src, width: 640 })).toBe("https://image.tmdb.org/t/p/w780/abc.jpg");
    expect(tmdbLoader({ src, width: 3000 })).toBe("https://image.tmdb.org/t/p/original/abc.jpg");
  });
  it("só usa o loader para imagens do TMDB", () => {
    expect(remoteImageProps("https://image.tmdb.org/t/p/w342/a.jpg").loader).toBe(tmdbLoader);
    expect(remoteImageProps("https://x.supabase.co/a.jpg")).toEqual({});
  });
});
