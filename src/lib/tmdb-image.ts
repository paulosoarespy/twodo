import type { ImageLoader } from "next/image";

const SIZES = [92, 154, 185, 342, 500, 780] as const;
const TMDB = /^https:\/\/image\.tmdb\.org\/t\/p\/[^/]+\//;

/**
 * Pede ao TMDB o tamanho certo em vez de passar pelo otimizador da Vercel
 * (mais rápido na primeira abertura e sem gastar a cota de otimização).
 */
export const tmdbLoader: ImageLoader = ({ src, width }) => {
  const size = SIZES.find((s) => s >= width);
  return src.replace(TMDB, `https://image.tmdb.org/t/p/${size ? `w${size}` : "original"}/`);
};

/** Props extras do `next/image` para uma URL remota: loader do TMDB quando couber. */
export function remoteImageProps(src: string | null | undefined): { loader?: ImageLoader } {
  return src && TMDB.test(src) ? { loader: tmdbLoader } : {};
}
