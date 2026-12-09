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

## 14a — lentidão depois da v2 (2026-12-08)
**Medição:** não foi possível medir logado em produção nesta etapa (o fork rodou sem a conta do usuário, e o preview não aceita login). As correções vêm da leitura do código; a medição antes/depois fica para o usuário (método da 07: fetch RSC logado, mediana de 5).

**Correções:**
- **Pôsteres e fotos do TMDB sem o otimizador da Vercel:** `remoteImageProps(src, larguraCss)` (`src/lib/tmdb-image.ts`) monta no servidor a URL do TMDB no menor tamanho que cobre 2x a largura (telas Retina), com teto em `w780`, e marca `unoptimized`: card de 140 px → `w342`, linha de 72 px → `w154`, topo do detalhe → `w780`. Antes, cada pôster passava por `/_next/image` (download do TMDB + conversão na primeira vez de cada tamanho). Não usar `loader` no `next/image` a partir de Server Component: função não atravessa para o cliente e derruba a página.
- **Esqueleto em toda tela de `(app)`:** `convidar`, `experiencias/nova`, `filmes/novo`, `restaurantes/novo`, `restaurantes/ranking`, `viagens/nova` e `viagens/[id]/editar` ganharam `loading.tsx` próprio (antes mostravam o esqueleto da lista da frente ou nada). Teste `loading-coverage.test.ts` impede tela nova sem esqueleto.
- **Home sem consulta repetida:** a contagem de filmes "quero ver" vem da lista que a Home já carrega (`want.length`), sem `countMovies`.
