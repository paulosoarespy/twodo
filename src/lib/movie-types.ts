/** Tipos de filme compartilhados com o cliente (sem `server-only`). */
export type MovieMeta = {
  year: number | null;
  overview: string | null;
  genres: string[];
  genre_ids: number[];
  tmdb_rating: number | null;
  runtime: number | null;
  original_title: string | null;
};

export type MovieResult = {
  external_id: string;
  title: string;
  image_url: string | null;
  metadata: MovieMeta;
};

export const TMDB_ATTRIBUTION =
  "Dados de filmes: TMDB. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.";
