const SIZES = [92, 154, 185, 342, 500, 780] as const;
const TMDB = /^https:\/\/image\.tmdb\.org\/t\/p\/[^/]+\//;

/**
 * URL do TMDB no menor tamanho que cobre 2x a largura em CSS (telas Retina), com teto em `w780`
 * (nunca o `original`, que passa de 1 MB). Fora do TMDB, devolve a URL como veio.
 */
export function tmdbSized(src: string, cssWidth: number): string {
  if (!TMDB.test(src)) return src;
  const need = cssWidth * 2;
  const size = SIZES.find((s) => s >= need) ?? SIZES[SIZES.length - 1];
  return src.replace(TMDB, `https://image.tmdb.org/t/p/w${size}/`);
}

/**
 * Props extras do `next/image` para imagem remota: no TMDB, a URL já no tamanho certo e
 * `unoptimized` (sem passar pelo otimizador da Vercel, mais rápido na primeira abertura).
 * Só dados simples: os componentes que usam isto são de servidor e o `next/image` é de
 * cliente, então nada de função (um `loader` aqui derrubaria a página).
 */
export function remoteImageProps(src: string | null | undefined, cssWidth: number): { src?: string; unoptimized?: boolean } {
  return src && TMDB.test(src) ? { src: tmdbSized(src, cssWidth), unoptimized: true } : {};
}
