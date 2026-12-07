# Performance — medições

## Regiões
- Supabase: `sa-east-1` (São Paulo).
- Funções da Vercel: `iad1` (EUA, padrão). Header `x-vercel-id: gru1::iad1::…` numa página dinâmica.

## Linha de base (2026-12-07, produção, antes da 07)
Método: `fetch` da página com header `RSC: 1` (o que a navegação por clique pede), logado, 5 vezes, `cache: no-store`, a partir do Brasil. Tempo total da resposta.

| Tela | Mediana | 5 medições (ms) |
|---|---|---|
| `/` (home + filme para hoje) | 2001 ms | 1438, 1737, 2001, 2064, 2403 |
| `/filmes` | 1816 ms | 1408, 1731, 1816, 1838, 2483 |
| `/filmes/[id]` | 1279 ms | 1134, 1217, 1279, 1363, 1594 |
| `/restaurantes` | 1029 ms | 968, 1005, 1029, 1110, 1190 |
| `/restaurantes/ranking` | 1265 ms | 1144, 1255, 1265, 1294, 1693 |
| Ação "Já assisti" (teste da 06) | ~5 s | observado no navegador |

Deslogado (só proxy + redirecionamento para `/login`): ~200 ms.

## Idas ao Supabase em série por tela (lidas no código)
1. `proxy.ts`: `auth.getUser()` (rede, Auth).
2. `getSessionState`: `auth.getUser()` de novo.
3. `getSessionState`: perfil ∥ membership.
4. `fetchMembers`: `space_members`.
5. `fetchMembers`: `profiles`.
6. Página: 1–3 rodadas próprias (ex.: `/filmes` lista + contagem; detalhe: item → (entries ∥ membros ∥ ratings ∥ rating_authors) → URLs assinadas).

São ~6–8 rodadas em série, cada uma iad1 ↔ São Paulo (~120 ms de ida e volta, mais o processamento) → 0,8–1,5 s só de rede, o que bate com as medianas.

## Esperas em série corrigidas (07)
- Sessão: `getUser` no proxy + `getUser` na página + perfil ∥ membership + 2 consultas de membros → `getClaims` local (proxy e página) + 1 `rpc("session_state")`.
- Páginas `/filmes`, `/filmes/[id]`, `/restaurantes`, `/restaurantes/[id]`, `/restaurantes/ranking`: o `guard` (sessão) roda em paralelo com as consultas da página.
- Detalhe do filme e do restaurante: item, registros, notas e quem avaliou em paralelo; membros vêm da sessão (já em cache na requisição), sem consulta extra.
- Ações e rotas de API: `getUser` → `getClaims` (`saveRating`, `saveProfile`, `/api/movies/search`, `/api/places/search`, `/api/places/photo`).
- Região das funções: `gru1` (São Paulo), junto do Supabase.
- `revalidatePath(..., "layout")` mantido: sem medição por etapa da ação (o preview não aceita login), não há número que justifique mudar.
