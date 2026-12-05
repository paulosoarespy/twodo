# 03b-restaurantes — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cada membro avalia o restaurante (ambiente, comida, atendimento e, a partir da 3ª visita, consistência); o espaço ganha uma nota, um **ranking por tiers** comparado com a nota do Google, uma seção de pontos negativos e tags para filtrar.

**Architecture:** tabela `ratings` (uma linha por autor por item, critérios em `jsonb`) com RLS e trigger que bloqueia consistência antes de 3 visitas. A nota do espaço e o tier são calculados por funções puras em `lib/ratings.ts` (testáveis) sobre os dados lidos no Server Component. Tags usam `items.tags` (já existe).

**Tech Stack:** o da 03a. Antes de escrever código Next, ler o guia relevante em `node_modules/next/dist/docs/`.

**Spec:** `briefing.md` (Restaurantes: avaliação, consistência, negativos, ranking, categorias/tags), `arquitetura.md`, `decisions.md`, plano `2026-12-05-03a-restaurantes.md` (pré-requisito: mesclado na `main`).

## Global Constraints
- Branch **`03b-restaurantes`** a partir da `main` com a 03a mesclada.
- Sem nomes reais (`user_a`, `user_b`).
- Critérios e escala: `ambiente`, `comida`, `atendimento`, `consistencia`, inteiros de **1 a 5**. Os três primeiros obrigatórios na avaliação; `consistencia` opcional e só aceita com **≥ 3 visitas** no item (validado na Server Action **e** no banco).
- Uma avaliação por membro por item (`unique (item_id, author_id)`); avaliar de novo substitui (upsert).
- Só itens `done` podem ser avaliados.
- Nota do membro = média dos critérios preenchidos. Nota do espaço = média das notas dos membros que avaliaram. Exibir com 1 casa decimal.
- Tiers (pela nota do espaço): **Top** ≥ 4,5 · **Ótimo** ≥ 4,0 · **Bom** ≥ 3,0 · **Ok** ≥ 2,0 · **Evitar** < 2,0. Itens sem avaliação não entram no ranking.
- Diferença para o Google = nota do espaço − `metadata.google_rating`, exibida com sinal ("+0,3 vs Google"); sem nota do Google → não exibe.
- Tags: minúsculas, `trim`, 1–24 caracteres, até **8** por item, sem duplicatas. Sugestões = tags já usadas no espaço + `metadata.category` do item.
- Conteúdo de cada autor na cor dele.

## Review Focus
1. **Visita apagada derruba o item para menos de 3** → a consistência já salva continua guardada, mas a nota do membro passa a ignorá-la até voltar a 3 visitas; o campo volta a ficar bloqueado. (Task 2)
2. **Só um dos dois avaliou** → nota do espaço = nota desse membro, com indicação "1 de 2 avaliaram". (Task 2)
3. **Restaurante manual sem nota do Google** no ranking → aparece sem a comparação, sem `NaN`. (Task 3)
4. **Tag com maiúsculas, espaços ou repetida** → normalizada e deduplicada ("Japonês " e "japonês" viram uma). (Task 4)
5. **Avaliar um item `want` pela URL** → recusado com "Registre uma visita antes de avaliar". (Tasks 1 e 2)

---

### Task 1: Banco — `ratings`

**Files:**
- Create: `supabase/migrations/<timestamp>_ratings.sql`, `tests/integration/ratings.test.ts`
- Modify: `src/types/database.ts` (regenerado)

**Interfaces:**
- Produces (SQL):
  - `ratings(id uuid pk, item_id → items on delete cascade, space_id (por trigger, do item), author_id uuid default auth.uid(), criteria jsonb not null, updated_at, unique (item_id, author_id))`.
  - Trigger `before insert or update` em `ratings`: valida que `criteria` só tem as 4 chaves permitidas, valores inteiros 1–5, as três obrigatórias presentes; item com `status = 'done'` (senão `raise 'item_not_done'`); se houver `consistencia`, exige `visit_count >= 3` em `item_stats` (senão `raise 'consistency_locked'`).
  - Policies: select para membros do espaço; insert/update/delete só com `author_id = auth.uid()` e `is_space_member(space_id)`.

- [ ] **Step 1:** `git checkout main && git pull && git checkout -b 03b-restaurantes`
- [ ] **Step 2: Testes que falham** — `ratings.test.ts`:
  - avaliar item `want` → erro contendo `item_not_done`
  - item `done` com 1 visita, `{ambiente:4, comida:5, atendimento:3}` → ok
  - mesmo com `consistencia: 4` → erro contendo `consistency_locked`; com 3 visitas → ok
  - `comida: 6`, `comida: 2.5` ou chave `preco` → erro
  - user_b vê a avaliação de user_a; user_b tenta alterar a de user_a → 0 linhas
  - user_a avalia de novo (upsert em `item_id,author_id`) → continua 1 linha dele
  - user_c (outro espaço) → não vê nada
- [ ] **Step 3:** `npm run test:integration` → FAIL.
- [ ] **Step 4:** Migration, `npm run db:push`, `npm run db:types`.
- [ ] **Step 5:** `npm run test:integration && npm run typecheck` → PASS.
- [ ] **Step 6:** Commit `feat: tabela de avaliações com consistência bloqueada até 3 visitas`.

### Task 2: Avaliar no restaurante

**Files:**
- Create: `src/lib/ratings.ts`, `src/lib/ratings.test.ts`, `src/components/ratings/rating-form.tsx`, `src/components/ratings/rating-form.test.tsx`, `src/components/ratings/rating-summary.tsx`, `src/actions/ratings.ts`
- Modify: `src/app/restaurantes/[id]/page.tsx`, `src/lib/items.ts` (`getRestaurant` traz ratings com autor)

**Interfaces:**
- Produces:
  - `type Criteria = { ambiente: number; comida: number; atendimento: number; consistencia?: number }`
  - `memberScore(c: Criteria, visitCount: number): number` — média de ambiente, comida, atendimento e, se `visitCount >= 3` e presente, consistência.
  - `spaceScore(ratings: { criteria: Criteria }[], visitCount: number): number | null` — média dos `memberScore`; `null` se vazio.
  - `formatScore(n: number): string` → `"4,3"`.
  - `ratingErrorMessage(err)` — `item_not_done` → "Registre uma visita antes de avaliar"; `consistency_locked` → "Consistência libera depois de 3 visitas"; outro → "Algo deu errado. Tente de novo."
  - Server Action `saveRating(itemId, prev, formData)` → `{ error?: string }` (upsert).

- [ ] **Step 1: Testes que falham** — `ratings.test.ts`: `memberScore({ambiente:4,comida:5,atendimento:3}, 1) === 4`; com `consistencia:1` e `visitCount 2` → `4`; com `visitCount 3` → `3.25`; `spaceScore([], 3) === null`; `spaceScore` de notas 4 e 3 → `3.5`; `formatScore(4.25) === "4,3"`; os três casos de `ratingErrorMessage`. `rating-form.test.tsx`: com `visitCount 2`, campo Consistência desabilitado com o texto "Libera depois de 3 visitas (faltam 1)"; com 3 habilitado; enviar sem comida mostra "Dê nota para ambiente, comida e atendimento".
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar. Na página do restaurante (`done`): `RatingSummary` com a nota do espaço grande, nota do Google ao lado, "N de 2 avaliaram" e a nota de cada membro com ícone e cor dele; botão "Avaliar" / "Editar minha avaliação" abre `RatingForm` (1–5 por critério, toque em estrelas/pontos). Em item `want`, a seção mostra "Registre uma visita para avaliar".
- [ ] **Step 4:** Seção **Pontos negativos** na página: lista as entries com `negative = true` (data, autor na cor dele, comentário); some se não houver.
- [ ] **Step 5:** `npm test && npm run build` → PASS.
- [ ] **Step 6:** Commit `feat: avaliação por membro, nota do espaço e pontos negativos`.

### Task 3: Ranking

**Files:**
- Create: `src/app/restaurantes/ranking/page.tsx`, `src/lib/ranking.ts`, `src/lib/ranking.test.ts`, `src/components/restaurants/ranking-list.tsx`
- Modify: `src/app/restaurantes/page.tsx` (link/aba "Ranking"), `src/lib/items.ts` (`listRanked()`)

**Interfaces:**
- Consumes: `spaceScore`, `formatScore` (Task 2).
- Produces:
  - `type Tier = "top" | "otimo" | "bom" | "ok" | "evitar"`; `TIER_LABEL: Record<Tier, string>` = Top, Ótimo, Bom, Ok, Evitar.
  - `tierFor(score: number): Tier` (limites das Global Constraints).
  - `googleDiff(score: number, google: number | null): string | null` → `"+0,3 vs Google"`, `"−0,5 vs Google"`, `"= Google"` quando a diferença arredondada é 0, `null` sem nota do Google.
  - `groupByTier(items: { score: number }[]): { tier: Tier; items: T[] }[]` — ordem Top → Evitar, itens por nota desc, tiers vazios omitidos.

- [ ] **Step 1: Testes que falham** — `tierFor`: 4.5 → top, 4.49 → otimo, 4.0 → otimo, 3.0 → bom, 2.0 → ok, 1.99 → evitar. `googleDiff(4.3, 4.0) === "+0,3 vs Google"`, `googleDiff(4.0, 4.5) === "−0,5 vs Google"`, `googleDiff(4.0, 4.04) === "= Google"`, `googleDiff(4, null) === null`. `groupByTier` ordena e omite vazios.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar `/restaurantes/ranking`: seções por tier, cada linha com posição, foto, nome, nota do espaço, diferença para o Google; link para a página do restaurante. Estado vazio: "Avalie um restaurante para ele aparecer no ranking".
- [ ] **Step 4:** `npm test && npm run build` → PASS.
- [ ] **Step 5:** Commit `feat: ranking de restaurantes por tiers comparado ao Google`.

### Task 4: Tags e filtro

**Files:**
- Create: `src/lib/tags.ts`, `src/lib/tags.test.ts`, `src/components/restaurants/tag-editor.tsx`, `src/components/restaurants/tag-filter.tsx`, `src/actions/tags.ts`
- Modify: `src/app/restaurantes/[id]/page.tsx`, `src/app/restaurantes/page.tsx`, `src/lib/items.ts` (`listRestaurants(status, tag?)`, `spaceTags()`)

**Interfaces:**
- Produces:
  - `normalizeTags(input: string[]): string[]` — trim, minúsculas, remove vazias e > 24 caracteres, deduplica, corta em 8.
  - `suggestTags(spaceTags: string[], category: string | null, current: string[]): string[]` — categoria normalizada primeiro, depois tags do espaço, sem as que o item já tem.
  - Server Action `setTags(itemId, tags: string[])` → `{ error?: string }`.
  - Filtro por URL: `/restaurantes?aba=fomos&tag=japonês`.

- [ ] **Step 1: Testes que falham** — `normalizeTags([" Japonês ", "japonês", "", "x".repeat(25), "barato"])` → `["japonês", "barato"]`; 10 tags → 8; `suggestTags(["barato","japonês"], "Restaurante japonês", ["barato"])` → `["restaurante japonês", "japonês"]`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar editor de tags na página do restaurante (chips removíveis, input com sugestões) e filtro em chips no topo da lista (vale nas duas abas e no ranking).
- [ ] **Step 4:** `npm test && npm run test:integration && npm run build` → PASS.
- [ ] **Step 5:** Commit `feat: tags e filtro de restaurantes`.

### Task 5: Verificação, docs e merge

- [ ] **Step 1:** Manual com as duas contas: user_a avalia um restaurante com 1 visita (consistência bloqueada); user_b avalia; nota do espaço é a média; registrar mais 2 visitas libera consistência; ranking mostra o item no tier certo com a diferença do Google; visita marcada como negativa aparece em Pontos negativos; tag criada por um aparece como sugestão para o outro e filtra a lista.
- [ ] **Step 2:** Atualizar `arquitetura.md` (`ratings`, cálculo da nota, tiers) e registrar no `decisions.md`.
- [ ] **Step 3:** Commit `docs: decisões e arquitetura da 03b`.
- [ ] **Step 4:** Com confirmação do usuário: push, preview, merge na `main`, push, produção. Voltar ao 00-princípios.
