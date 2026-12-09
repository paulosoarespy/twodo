# 14a · Rapidez, busca e filmes — Plano de implementação

> **Para quem executa:** use `superpowers:executing-plans` tarefa por tarefa (fork do 00-princípios). Passos com checkbox (`- [ ]`). Pré-requisito: `main` com 12a, 12b, 12c e 13 mescladas.

**Objetivo:** app mais rápido para abrir e trocar de tela, filmes em lista vertical, adicionar filme sem sair da busca, busca com conteúdo antes de digitar, botão "x" nos campos de busca e restaurantes de Uberaba (ou de onde o casal está) aparecendo primeiro.

**Arquitetura:** sem migration. Medir antes de mexer na performance (mesmo método da 07). Busca de filmes passa a mostrar tendências do TMDB (`trendingMovies` já existe) e resultados com adição no lugar (`addMovie` ganha modo sem redirect). Busca de lugares aceita um ponto `near` vindo do celular, com `PLACES_BIAS` como reserva.

**Stack:** Next 16.5, React 19, Tailwind 4, Supabase, Vitest + Testing Library.

**Spec:** ideias 2, 3, 5, 6, 7 e 8 em `docs/superpowers/plans/2026-12-08-14-ideias.md`.

**Branch:** `14a-rapidez-filmes`.

## Restrições globais
- Tudo da 12a/12b/12c continua valendo (Inter, `text-*`, botão sem afundar, 16 px mínimo, kit `src/components/kit/`).
- Chaves (TMDB, Geoapify, Google) só no servidor. A localização do celular nunca vai em URL de página nem em log; só no `fetch` para `/api/places/search`, arredondada a 2 casas (~1 km).
- Localização só com permissão do navegador e só quando a pessoa toca em buscar restaurante. Negou ou falhou: segue com `PLACES_BIAS`, sem mensagem de erro.
- Desempenho não pode regredir em nenhuma tela medida.

## Foco de revisão
1. **Toque duplo em "Quero ver"** não cadastra o filme duas vezes. Teste na Tarefa 3.
2. **Filme já na lista** aparece na busca com o check, não com o botão. Teste na Tarefa 3.
3. **TMDB fora do ar** ao abrir a busca: sem tendências, campo continua funcionando e o cadastro manual aparece. Teste na Tarefa 4.
4. **"x" com o teclado aberto** limpa e mantém o foco no campo. Teste na Tarefa 2.
5. **`near` inválido** (`abc`, fora de -180..180/-90..90) é ignorado no servidor. Teste na Tarefa 5.

---

### Tarefa 1: Medir e corrigir a lentidão
**Arquivos:** `docs/performance.md`; os que a medição apontar.
- [ ] **Passo 1:** medir em produção, logado, mediana de 5, igual à 07: Home, `/filmes`, `/filmes/[id]`, `/restaurantes`, `/experiencias`, `/viagens`, `/match`. Separar abertura fria (primeiro acesso) de troca de tela (navegação no app). Registrar em `docs/performance.md` ao lado da linha pós-07 (home 0,40 s, `/filmes` 0,18 s).
- [ ] **Passo 2:** com `PERF_LOG=1` num preview ou local apontando para produção, achar as etapas mais lentas da Home e de `/filmes`.
- [ ] **Passo 3:** corrigir pelo que a medição mostrar. Conferir nesta ordem:
  - consultas da Home em série ou repetidas (próxima viagem, prateleiras, linha do tempo, recomendação TMDB): `Promise.all` e a recomendação em `Suspense` próprio;
  - pôsteres e fotos: `next/image` com `sizes` do tamanho real do card (prateleira ~140 px, grade ~50vw);
  - links da barra de baixo e dos atalhos com `prefetch` (padrão do `Link`), sem `prefetch={false}`;
  - `loading.tsx` em toda rota de `(app)` (hoje faltam pelo menos `convidar`, `restaurantes/ranking` e as páginas `nova`/`novo`/`editar`);
  - fonte Inter com `display: swap` e só os pesos usados.
- [ ] **Passo 4:** medir de novo e anotar o depois em `docs/performance.md`. Esperado: nenhuma tela pior que antes; Home e `/filmes` de volta perto da linha pós-07.
- [ ] **Passo 5: Commit.** `perf: <o que mudou>`

### Tarefa 2: Botão "x" nos campos de busca
**Arquivos:** Criar `src/components/kit/search-field.tsx` e `search-field.test.tsx`; Modificar `src/components/kit/searchable-list.tsx`, `src/components/movies/movie-search.tsx`, `src/components/restaurants/place-search.tsx`.
- **Produz:** `SearchField({ value, onChange, placeholder, label, autoFocus? })`: a pílula de vidro atual de `SearchableList` + botão `X` (`aria-label="Limpar busca"`, alvo de 44 px) que só aparece com texto. `type="search"` nativo esconde o "x" do Safari (`[&::-webkit-search-cancel-button]:hidden`) para não ter dois.
- [ ] **Passo 1: Testes que falham:** sem texto não há botão "Limpar busca"; com "abc", clicar limpa (`value` vira `""`) e o input continua com foco.
- [ ] **Passo 2:** `npm test -- search-field`. Esperado: FALHA.
- [ ] **Passo 3:** implementar e usar `SearchField` nas três buscas.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(kit): campo de busca com botão de limpar`

### Tarefa 3: Adicionar filme sem sair da busca
**Arquivos:** Modificar `src/actions/movies.ts`, `src/components/movies/movie-search.tsx`, `src/app/(app)/filmes/novo/page.tsx`; Teste `src/components/movies/movie-search.test.tsx`, `src/actions/movies.test.ts`.
- **Produz:** `quickAddMovie(tmdbId: number, status: "want" | "done"): Promise<{ id?: string; error?: string }>` em `movies.ts`: mesma validação e insert de `addMovie`, sem `redirect`, com `revalidateKind("movie")`. Se o filme já está no espaço (mesmo `external_id`), devolve o `id` existente sem erro. `addMovie` continua para quem quiser abrir a tela.
- A página `/filmes/novo` recebe do servidor os `external_id` de filmes já no espaço e passa para `MovieSearch` (`inList: Record<string, string>` = externalId → itemId).
- Cada resultado: pôster + título + ano/gênero formam um `Link` para a tela do filme (se já está na lista, `/filmes/<id>`; se não, o toque no corpo do card também usa `quickAddMovie(..., "want")` e então navega). Botões à direita: "Quero ver" (vira ícone `Check` + "Na lista", desabilitado) e "Já vimos".
- [ ] **Passo 1: Testes que falham:**
  - clicar "Quero ver" chama `quickAddMovie(603, "want")` uma vez e mostra "Na lista"; dois cliques rápidos → uma chamada só;
  - filme com `external_id` em `inList` já aparece com "Na lista";
  - action: `quickAddMovie` com filme já no espaço devolve o id existente e não insere de novo.
- [ ] **Passo 2:** `npm test -- movie-search movies`. Esperado: FALHA.
- [ ] **Passo 3:** implementar. Estado otimista por `external_id`; erro volta o botão e mostra a mensagem.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(filmes): adicionar à lista sem sair da busca`

### Tarefa 4: Busca de filmes com conteúdo antes de digitar
**Arquivos:** Modificar `src/app/(app)/filmes/novo/page.tsx`, `src/components/movies/movie-search.tsx`; Criar `src/app/api/movies/trending/route.ts` só se a página não puder buscar no servidor (preferir buscar no servidor com `cachedTrending` em `src/lib/tmdb-cache.ts`).
- Ao abrir `/filmes/novo`, sem texto: seção "Em alta" com até 20 de `trendingMovies()` (cache de 1 h), no mesmo card de resultado da Tarefa 3.
- Ao digitar: busca com debounce de 300 ms a partir de 2 letras (sem botão "Buscar"; Enter também busca). A seção "Em alta" some enquanto há texto e volta ao limpar.
- TMDB indisponível: sem "Em alta", campo funcionando, "Cadastrar manualmente" visível.
- [ ] **Passo 1: Testes que falham:** sem texto mostra "Em alta" com os filmes recebidos; digitar "ma" esconde "Em alta" e chama a busca uma vez depois de 300 ms; lista de tendências vazia não mostra o título "Em alta".
- [ ] **Passo 2:** `npm test -- movie-search`. Esperado: FALHA.
- [ ] **Passo 3:** implementar (timers falsos do Vitest no teste do debounce).
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(filmes): em alta na busca e busca enquanto digita`

### Tarefa 5: Filmes em lista vertical
**Arquivos:** Criar `src/components/kit/list-toggle.tsx`, `src/components/kit/poster-row.tsx`; Modificar `src/app/(app)/filmes/page.tsx`, `src/lib/movies.ts` (`parseMovieView`); Teste `src/components/kit/kit.test.tsx`, `src/lib/movies.test.ts`.
- `?ver=lista` na URL de `/filmes` troca as prateleiras da aba por uma lista vertical de todos os filmes da aba, um embaixo do outro. Sem `ver` = prateleiras (atual). Botão de alternar (ícones `LayoutList`/`GalleryHorizontal`, `aria-label` "Ver em lista"/"Ver em prateleiras") ao lado das abas.
- `PosterRow`: pôster de 72×108 à esquerda, título `text-body-strong` em até 2 linhas, gênero · ano, nota do casal se houver, favorito. Linha inteira é link para o filme. Lista em `ListGroup`.
- Na aba "Quero ver" em lista: card do sorteio e Match continuam no topo; depois a lista inteira de "Quero ver". Em "Já vimos" e "Favoritos" em lista: só a lista completa da aba, sem prateleiras.
- Os links de "Ver todos" das prateleiras (`SectionTitle href`) passam a abrir `?lista=<aba>&ver=lista`.
- [ ] **Passo 1: Testes que falham:** `parseMovieView("lista") === "list"`, qualquer outra coisa `"shelves"`; `PosterRow` renderiza título, "Aventura · 2007" e link para `/filmes/<id>`.
- [ ] **Passo 2:** `npm test -- kit movies`. Esperado: FALHA.
- [ ] **Passo 3:** implementar. Aplicar o mesmo `?ver=lista` em Restaurantes e Experiências só se couber no mesmo componente sem mudar o layout delas; se não, deixar anotado no `decisions.md`.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(filmes): ver a lista inteira um embaixo do outro`

### Tarefa 6: Restaurantes perto de onde vocês estão
**Arquivos:** Modificar `src/lib/places/types.ts` (`search(query, near?)`), `geoapify.ts`, `google.ts`, `src/lib/places-cache.ts`, `src/app/api/places/search/route.ts`, `src/components/restaurants/place-search.tsx`; Teste `geoapify.test.ts`, `google.test.ts`, `route.test.ts`, `src/lib/places/near.test.ts`.
- **Produz:** `parseNear(raw: string | null): { lon: number; lat: number } | null` em `src/lib/places/near.ts`: aceita `"<lon>,<lat>"`, arredonda a 2 casas, recusa fora de faixa ou não numérico.
- `PlacesProvider.search(query, near?)`. Geoapify: `near` vira `bias=proximity:lon,lat`; sem `near`, usa `PLACES_BIAS` como hoje. Google: `locationBias` circular de 30 km no ponto. Cache por `query + near arredondado`.
- Cliente: ao focar a busca de restaurante pela primeira vez, pede `navigator.geolocation.getCurrentPosition` (timeout 5 s, `maximumAge` 1 h) e guarda o ponto arredondado em `sessionStorage`; manda `&near=lon,lat` no `fetch`. Negou/falhou: não manda.
- Configuração imediata, fora do código: `PLACES_BIAS=-47.9319,-19.7483` (Uberaba) na Vercel, para quem nega a localização. Avisar o usuário no PR.
- [ ] **Passo 1: Testes que falham:**
  - `parseNear("-47.9319,-19.7483")` → `{ lon: -47.93, lat: -19.75 }`; `parseNear("abc")`, `parseNear("200,10")` → `null`;
  - Geoapify com `near` monta `bias=proximity%3A-47.93%2C-19.75` mesmo com `PLACES_BIAS` definido;
  - rota com `near=abc` chama a busca sem ponto.
- [ ] **Passo 2:** `npm test -- places near`. Esperado: FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(restaurantes): busca prioriza onde vocês estão`

### Tarefa 7: Verificação, registro e PR
- [ ] **Passo 1:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Esperado: tudo passa.
- [ ] **Passo 2: No celular:** "x" limpa sem fechar o teclado; "Quero ver" vira check sem sair da busca; "Em alta" aparece e some ao digitar; `/filmes?ver=lista` mostra todos; busca de restaurante em Uberaba mostra os de lá primeiro.
- [ ] **Passo 3:** registrar no `decisions.md`: medições antes/depois, `SearchField`, `quickAddMovie`, "Em alta" + busca com debounce, `?ver=lista`, `near` da localização com `PLACES_BIAS` de reserva.
- [ ] **Passo 4:** commit `docs: decisões da 14a` (sem `Co-Authored-By`) e `git push -u origin 14a-rapidez-filmes`.
- [ ] **Passo 5:** `gh pr create --base main --head 14a-rapidez-filmes --title "14a: rapidez, busca e filmes"`, corpo com resumo, medições e testes, sem "Generated with Claude Code". Mandar o link ao usuário. **Não fazer merge.**
