# 08a — Experiências Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** terceira frente do TwoDo, a de experiências avulsas (ex.: nadar com golfinhos), com "Quero fazer" e "Feito", registro de quando fizeram, nota às cegas e favorito. Junto entram as correções pendentes da 06.

**Architecture:** reaproveita `items` (o `kind = 'experience'` já existe no check), `entries` (cada vez que fizeram) e `ratings` (`{nota}` 1–5, como filme). Os rótulos que hoje dependem de `kind === "movie"` passam a sair de um mapa único por kind (`src/lib/kind-labels.ts`), o que também corrige "Apagar visita" no filme. Viagens ficam para a 08b, que vai ligar restaurantes e experiências a um destino.

**Tech Stack:** Next.js 16 (App Router, Server Actions), Supabase (RLS por `space_id`), shadcn/ui, Vitest, zod.

**Spec:** `briefing.md` (seção "3. Experiências e viagens", item de experiências avulsas) e `decisions.md` (entradas da 06 e da 07).

## Global Constraints
- Nunca nomes reais em código, seeds, testes ou commits (`user_a`, `user_b`).
- Toda tabela de conteúdo tem RLS por `space_id`; toda ação grava o autor.
- Cores de usuário só via `--primary` / `--primary-strong` / `--primary-soft` e `authorColor()`.
- Preferir componentes shadcn/ui; responder e documentar em português.
- Next 16: consultar `node_modules/next/dist/docs/` antes de API nova.
- Desempenho da 07 não pode regredir: `guard` em paralelo com as consultas, `timed()` nas funções de lib, `loading.tsx` nas rotas novas, `getClaims` nas ações.
- Experiência é só cadastro manual (`source = 'manual'`), sem API externa.
- Título 1–120 caracteres; local até 120; nota da experiência `{nota}` de 1 a 5.

## Review Focus
1. Nota às cegas na experiência: quem não avaliou não vê a nota do outro (mesmo RLS dos filmes). Teste de integração na Task 2.
2. Restaurante não pode receber `{nota}` e experiência não pode receber critérios de restaurante. Teste de integração na Task 2.
3. Rótulos: filme diz "sessão", restaurante "visita", experiência "vez", inclusive no botão de apagar e no `confirm`. Teste unitário na Task 1.
4. `toggleRewatch` em restaurante ou experiência devolve erro e não altera nada. Teste na Task 1.
5. Experiência sem nenhum registro: o detalhe mostra o estado vazio e o botão "Marcar como feito"; nota só depois de feito. Teste de componente na Task 4.

---

### Task 1: Rótulos por kind e correções da 06

**Files:**
- Create: `src/lib/kind-labels.ts`, `src/lib/kind-labels.test.ts`
- Modify: `src/lib/revalidate.ts` (`ItemKind` ganha `"experience"`; `kindPath` devolve `"/experiencias"`)
- Modify: `src/components/entries/delete-entry-button.tsx`, `entry-form.tsx`, `add-entry.tsx`, `entry-list.tsx` (recebem `kind: ItemKind` e usam o mapa no lugar de `movie ?`)
- Modify: `src/actions/items.ts` (`toggleRewatch` só para filme)
- Modify: `src/lib/movies.ts` (`spaceMovieIds` também exclui manuais pelo título)
- Test: `src/actions/movies.test.ts` ou novo teste de `items`, `src/components/entries/*.test.tsx`

**Interfaces:**
- Produces: `type ItemKind = "restaurant" | "movie" | "experience"` (em `revalidate.ts`); `kindLabels(kind: ItemKind): KindLabels`, com `KindLabels = { entry: string; addEntry: string; saveEntry: string; deleteEntry: string; confirmDelete: string; empty: string; dateLabel: string; photoAlt: string; duplicate: string }`.
- Produces: `normalizeTitle(s: string): string` (minúsculas, sem acento, sem espaços extras), exportada de `src/lib/movies.ts`.

- [ ] **Step 1: testes do mapa de rótulos**

```ts
expect(kindLabels("movie").deleteEntry).toBe("Apagar sessão");
expect(kindLabels("movie").confirmDelete).toBe("Apagar esta sessão?");
expect(kindLabels("restaurant").deleteEntry).toBe("Apagar visita");
expect(kindLabels("experience").deleteEntry).toBe("Apagar registro");
expect(kindLabels("experience").addEntry).toBe("Marcar como feito");
expect(kindLabels("experience").empty).toBe("Ainda não fizeram");
expect(kindLabels("experience").duplicate).toBe("Essa experiência já está na lista");
expect(normalizeTitle("  Interestelar ")).toBe(normalizeTitle("interestelar"));
expect(normalizeTitle("Ação")).toBe("acao");
```

Os textos de restaurante e filme continuam os de hoje ("Registrar visita", "Salvar visita", "Data", "Nenhuma visita ainda", "Foto da visita"; "Marcar como assistido", "Quando vocês assistiram?", "Ainda não assistiram", "Foto da sessão"). Para experiência: `saveEntry` "Marcar como feito", `dateLabel` "Quando vocês fizeram?", `photoAlt` "Foto da experiência".

- [ ] **Step 2: rodar e ver falhar** — `npm test -- kind-labels` → FAIL (módulo não existe).
- [ ] **Step 3: implementar** `kind-labels.ts` e trocar os `movie ?` dos componentes de `entries` pelo mapa. Campo "prato" e selo "negativo" continuam só em restaurante. `itemErrorMessage` (em `src/lib/items.ts`) passa a usar `kindLabels(kind).duplicate`.
- [ ] **Step 4: `toggleRewatch`** — filtrar `.eq("kind", "movie")` no update; se nenhuma linha mudar, devolver `{ error: "Só filmes podem ir para rever." }`. Teste: chamar com id de restaurante devolve esse erro.
- [ ] **Step 5: recomendação** — `spaceMovieIds` passa a devolver `{ tmdbIds: Set<string>; titles: Set<string> }` (títulos normalizados de todos os filmes do espaço); `getRecommendation` descarta candidatos do TMDB cujo título normalizado esteja em `titles`. Teste em `recommendation.test.ts`: com o título "Interestelar" no espaço como manual, um candidato "Interestelar" é descartado.
- [ ] **Step 6: verificar** — `npm test`, `npm run typecheck`, `npm run lint` → tudo verde.
- [ ] **Step 7: commit** — `git commit -m "fix: rótulos por tipo (apagar sessão), rever só em filme e recomendação sem repetir manual"`

### Task 2: Nota de experiência no banco

**Files:**
- Create: `supabase/migrations/<timestamp>_experience_ratings.sql` (`npm run db:new experience_ratings`)
- Modify: `src/types/database.ts` (`npm run db:types`, se mudar algo)
- Test: `tests/integration/experience-ratings.test.ts`

**Interfaces:**
- Produces: `ratings_validate()` aceita `kind = 'experience'` com exatamente `{nota}` 1–5 (mesmo ramo do filme: `elsif v_kind in ('movie', 'experience')`).

- [ ] **Step 1: teste de integração** (padrão dos testes de RLS existentes, `user_a` e `user_b` no mesmo espaço):
  - `user_a` cria experiência e registra uma vez → status `done`;
  - `user_a` avalia `{nota: 4}` → ok; `{comida: 4, ambiente: 4, atendimento: 4}` → erro `invalid_criteria`;
  - `user_b` não vê a nota de `user_a` antes de avaliar e vê depois;
  - experiência em `want` → `item_not_done`;
  - restaurante com `{nota: 4}` → `invalid_criteria`.
- [ ] **Step 2: rodar** `npm run test:integration -- experience-ratings` → FAIL.
- [ ] **Step 3: migration** com `create or replace function public.ratings_validate()`, copiando a da `movie_ratings` e trocando só o `elsif`.
- [ ] **Step 4: aplicar** `npm run db:push` e rodar de novo → PASS. Rodar `npm run test:integration` inteiro → verde.
- [ ] **Step 5: ação de nota** — em `src/actions/ratings.ts`, `if (item.kind === "movie" || item.kind === "experience")` usa `movieSchema`. `RateButton` e `RatingForm` aceitam `kind: ItemKind` (experiência usa a mesma UI de nota única do filme). Teste em `ratings.test.ts`: experiência com nota 4 salva.
- [ ] **Step 6: commit** — `git commit -m "feat: nota de experiência"`

### Task 3: Dados e ações de experiência

**Files:**
- Create: `src/lib/experiences.ts`, `src/actions/experiences.ts`, `src/actions/experiences.test.ts`
- Modify: `src/lib/validation.ts`, `src/lib/validation.test.ts`

**Interfaces:**
- Consumes: `ItemKind`, `kindLabels` (Task 1); `timed`; `getSessionState`.
- Produces:
  - `type ExperienceMeta = { place?: string | null; link?: string | null }`
  - `experienceSchema` (zod): `title` 1–120 (trim, "Dê um nome à experiência."), `place` opcional até 120, `link` opcional, URL `http(s)` válida ("Link inválido.")
  - `listExperiences(status: ItemStatus): Promise<ExperienceListItem[]>` com `ExperienceListItem = Item & { score: number | null; done_count: number; last_done: string | null }`; favoritos primeiro, depois `last_done` (Feito) ou `created_at` (Quero fazer), decrescente
  - `countExperiences(): Promise<Record<ItemStatus, number>>`
  - `getExperienceDetail(id: string): Promise<ExperienceDetail | null>` no mesmo formato de `getMovieDetail` (entradas, notas, `pendingAuthors`), com consultas em paralelo
  - `addExperience(_prev: ItemFormState, formData: FormData): Promise<ItemFormState>` → cria com `kind 'experience'`, `source 'manual'`, `status` do form (`want` padrão) e `redirect` para `/experiencias/<id>`
  - `toggleFavorite`, `setStatus`, `deleteItem`, `addEntry`, `deleteEntry` já são genéricos; conferir que revalidam via `revalidateKind(kind)`.

- [ ] **Step 1: testes de validação** — título vazio → "Dê um nome à experiência."; 121 caracteres → erro; `link: "javascript:alert(1)"` → "Link inválido."; `link: "https://exemplo.com"` → ok; `place` vazio → `null`.
- [ ] **Step 2: teste de ação** (mock do Supabase como em `movies.test.ts`): `addExperience` com título válido insere `{ kind: "experience", source: "manual", title, metadata: { place, link } }`; título vazio devolve o erro sem inserir.
- [ ] **Step 3: rodar e ver falhar.**
- [ ] **Step 4: implementar** lib e ação, com as funções de lib envoltas em `timed()`.
- [ ] **Step 5: rodar** `npm test` → PASS.
- [ ] **Step 6: commit** — `git commit -m "feat: dados e ações de experiência"`

### Task 4: Telas de experiências

**Files:**
- Create: `src/app/(app)/experiencias/page.tsx`, `loading.tsx`, `nova/page.tsx`, `[id]/page.tsx`, `[id]/loading.tsx`
- Create: `src/components/experiences/experience-card.tsx`, `experience-form.tsx`, `experience-header.tsx`, `experience-actions.tsx` (+ testes `experience-card.test.tsx`, `experience-form.test.tsx`)
- Modify: `src/components/nav/bottom-nav.tsx` (4º item "Experiências", ícone `Sparkles`)
- Modify: `src/components/page-skeletons.tsx` (reaproveitar os skeletons de filmes; criar um só se o layout for diferente)

**Interfaces:**
- Consumes: tudo da Task 3, `RateButton`/`RatingSummary` com `kind="experience"`, `AddEntry`/`EntryList` com `kind="experience"`, `FavoriteButton`.

- [ ] **Step 1: testes de componente**
  - `ExperienceCard` mostra título, local (se houver), "Feito 2×" quando `done_count = 2`, e o selo de favorito;
  - `ExperienceForm` sem título mostra "Dê um nome à experiência.";
  - detalhe sem registros mostra "Ainda não fizeram" e o botão "Marcar como feito", sem botão de nota.
- [ ] **Step 2: rodar e ver falhar.**
- [ ] **Step 3: lista `/experiencias`** — abas "Quero fazer" / "Feito" com contagem (`?lista=want|done`, padrão `want`), botão "Nova experiência", estado vazio "Nenhuma experiência ainda". O `guard` roda em paralelo com `listExperiences` e `countExperiences`, como em `/filmes`.
- [ ] **Step 4: `/experiencias/nova`** — form com título, local, link e "Já fizemos?" (status). Usa `useActionState` como `manual-movie-form.tsx`.
- [ ] **Step 5: `/experiencias/[id]`** — cabeçalho (título, local, link externo `rel="noopener noreferrer"`), favorito, registros (`EntryList` + `AddEntry`), nota (`RatingSummary` + `RateButton`, só com status `done`), menu com "Mover para Quero fazer" e "Apagar" (`alert-dialog`). `notFound()` quando `null`.
- [ ] **Step 6: navegação** — 4 itens no `BottomNav`; conferir em 375 px que cabem sem quebrar.
- [ ] **Step 7: verificar** — `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` → verde. No `npm run dev`: criar experiência, marcar como feito com foto, avaliar, favoritar, apagar o registro (rótulo "Apagar registro"), apagar a experiência.
- [ ] **Step 8: commit** — `git commit -m "feat: telas de experiências"`

### Task 5: Fechamento

**Files:**
- Modify: `decisions.md`, `arquitetura.md` (rotas e `kind-labels`), `briefing.md` (marcar 08a)

- [ ] **Step 1:** registrar no `decisions.md`: experiência com nota única 1–5 às cegas, rótulos por kind, `toggleRewatch` só em filme, recomendação ignora título de filme manual, 4º item na navegação.
- [ ] **Step 2:** `npm test`, `npm run test:integration`, `npm run build` → verde.
- [ ] **Step 3:** push da branch `08a-experiencias` e `gh pr create` com o que muda, os testes e o roteiro de teste manual. Sem `Co-Authored-By` e sem "Generated with Claude Code". Não fazer merge.
