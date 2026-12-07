# 05-experiencia-restaurantes — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** deixar os restaurantes com cara de "nosso" com o bloco de prioridade Alta da ideia: nota às cegas com revelação, nota de cada pessoa na cor dela e pódio no ranking.

**Architecture:** a nota às cegas é imposta no banco. A policy de leitura de `ratings` só mostra a avaliação de outro membro depois que eu avaliei o mesmo item, usando a função `security definer` `has_rated(item_id)` para evitar recursão de RLS. Não existe estado "revelado" gravado: ele é derivado de "eu já avaliei". A função `rating_authors(item_id)` informa quem já avaliou, sem as notas, para a tela dizer "user_b já avaliou". O pódio é um componente novo acima do `RankingList`, que passa a começar na 4ª posição.

**Tech Stack:** o atual (Next 16 com `cacheComponents`, Supabase com RLS, shadcn/ui, Vitest). Antes de escrever código Next, consultar `node_modules/next/dist/docs/`.

**Spec:** `docs/ideias/2026-12-06-experiencia-restaurantes.md` (seções 4 e 5, linha "Alta" da priorização) e `decisions.md` (regras da 03b: nota do espaço = média das notas dos membros; tiers).

## Fora deste plano (próximas etapas)
- Prioridade Média: microanimações ao adicionar, "perto de você", sorteio. Fica para um plano 06.
- Prioridade Baixa: mapa, conquistas, linha do tempo, swipe.
- Aviso ao outro membro: depende de push no PWA, que ainda não existe.

## Decisões deste plano (respondem às perguntas em aberto da ideia)
- **A revelação é por item, não por visita.** A avaliação já é uma por membro e por item (03b). Eu vejo a nota do outro quando eu também tenho avaliação naquele item. Editar depois não esconde de novo.
- **Quem não avaliou não vê a nota do outro em lugar nenhum,** inclusive no ranking. Por isso o ranking de cada pessoa só inclui os itens que ela avaliou. A nota do espaço continua sendo a média dos membros visíveis; quando os dois avaliaram, é a média dos dois (a mesma da 03b).
- **Momento da revelação:** `saveRating` devolve `revealed: true` quando a avaliação acabou de destravar a do outro (antes eu não tinha avaliado e o outro já tinha). O `RateButton` mostra então um bloco "Notas reveladas!" com animação curta (`motion-safe:animate-in fade-in zoom-in-95`, de `tw-animate-css`, que o shadcn já instala; se não estiver instalado, usar uma transição CSS de opacity/scale de 300 ms).

## Global Constraints
- Nada de nomes reais; nos testes, use `user_a`, `user_b` e `user_c`.
- Toda tabela de conteúdo mantém RLS por `space_id`.
- As cores vêm de `author.color` (`profiles.color`). Não hardcodar cores de usuário.
- Textos de UI em português, exatamente como estão escritos aqui.
- Não quebrar a regra da 03b: "consistência só com ≥ 3 visitas". O trigger `ratings_validate` não muda.
- Se a 04-branding já tiver sido mesclada, use `<Avatar>` no lugar de `{author.icon}` em todos os componentes deste plano.

## Review Focus
1. **Espaço com 1 membro:** a pessoa avalia sozinha. Não existe "outro" para esconder; a nota aparece normalmente e não há bloco de revelação. Teste na Task 3.
2. **Outro membro avaliou e eu não:** nenhum caminho pode vazar a nota, nem `getRestaurant`, nem `listRanked`, nem um select direto na tabela. Testes nas Tasks 1 e 2.
3. **Apagar a minha avaliação** volta a esconder a do outro, porque a regra é derivada. Teste na Task 1.
4. **Pódio com menos de 3 itens:** 1 ou 2 itens aparecem só no pódio, e a lista abaixo fica vazia sem a mensagem de "Avalie um restaurante". Teste na Task 4.
5. **Membro sem cor** (`color` nulo, perfil antigo): o elemento cai em `var(--primary)`. Teste na Task 3.

---

### Task 1: Nota às cegas no banco

**Files:**
- Create: `supabase/migrations/<timestamp>_ratings_blind.sql` (via `npm run db:new ratings_blind`)
- Modify: `tests/integration/ratings.test.ts`
- Modify: `src/types/database.ts` (via `npm run db:types`)

**Interfaces:**
- Produces:
  - `public.has_rated(p_item_id uuid) returns boolean`: `security definer`, `stable`, `search_path = ''`. Responde se existe avaliação de `auth.uid()` no item.
  - `public.rating_authors(p_item_id uuid) returns setof uuid`: `security definer`, `stable`. Devolve os `author_id` das avaliações do item, mas só se `is_space_member` do espaço do item for verdadeiro; caso contrário, devolve vazio.
  - A policy de select "membros veem avaliações" é substituída por `is_space_member(space_id) and (author_id = auth.uid() or has_rated(item_id))`.
  - `grant execute` das duas funções para `authenticated`.

- [ ] **Step 1: Escrever os testes que falham** em `ratings.test.ts`, num `describe("nota às cegas")` com um item `done` novo:
  - `user_b avalia; user_a não vê a avaliação de user_b`: o select de `ratings` por `user_a` no item devolve `[]`.
  - `user_a vê que user_b avaliou`: `rpc("rating_authors", { p_item_id })` por `user_a` devolve `[userB.id]`.
  - `depois de avaliar, user_a vê as duas`: `user_a` faz upsert, e o select devolve 2 linhas.
  - `apagar a própria avaliação esconde de novo`: `user_a` apaga a dele, e o select devolve `[]`.
  - `user_c (outro espaço) não vê autores`: `rating_authors` por `user_c` devolve `[]`.
- [ ] **Step 2:** `npm run test:integration -- ratings` → os 5 novos falham (o 1º e o 4º veem a linha, e `rating_authors` não existe).
- [ ] **Step 3:** escrever a migration (funções, `drop policy` + `create policy`, grants). Rodar `npm run db:push` e depois `npm run db:types`.
- [ ] **Step 4:** `npm run test:integration` → tudo passa, incluindo os testes antigos de ratings.
- [ ] **Step 5:** commit `feat: nota às cegas com RLS em ratings`.

### Task 2: Dados e action cientes da revelação

**Files:**
- Modify: `src/lib/items.ts` (`RestaurantDetail`, `getRestaurant`)
- Modify: `src/actions/ratings.ts`
- Test: `src/lib/ratings.test.ts`, `src/actions/ratings.test.ts` (criar se não existir; mockar `@/lib/supabase/server` como nos testes de actions existentes)

**Interfaces:**
- Consumes: `rating_authors` (Task 1).
- Produces:
  - `RestaurantDetail` ganha `pendingAuthors: Member[]`, os membros que avaliaram mas cuja nota está escondida para mim (estão em `rating_authors` e não estão em `ratings`).
  - `RatingFormState` ganha `revealed?: boolean`.
  - Em `src/lib/ratings.ts`: `wasRevealed(before: { mine: boolean; others: number }): boolean`, que devolve `!before.mine && before.others > 0`.

- [ ] **Step 1:** testes de `wasRevealed`:
  - `({mine:false, others:1}) → true`
  - `({mine:true, others:1}) → false`
  - `({mine:false, others:0}) → false`
- [ ] **Step 2:** teste da action: com mock em que `rating_authors` devolve `[outro]` e não há avaliação minha antes do upsert, `saveRating` devolve `{ ok: true, revealed: true }`. Na segunda chamada (agora `mine` = true) devolve `revealed: false`.
- [ ] **Step 3:** rodar `npm test` → falham.
- [ ] **Step 4:** implementar.
  - `saveRating`: antes do upsert, chamar `rpc("rating_authors")` e comparar com `auth.getUser()` para obter `before`.
  - `getRestaurant`: buscar `rating_authors` junto com as avaliações e montar `pendingAuthors` a partir dos membros já carregados.
  - `listRanked` não muda, porque o RLS já filtra. Adicionar um comentário de uma linha explicando isso.
- [ ] **Step 5:** `npm test` e `npm run typecheck` passam.
- [ ] **Step 6:** commit `feat: getRestaurant e saveRating sabem quando a nota é revelada`.

### Task 3: Nota de cada pessoa na cor dela e bloco de revelação

**Files:**
- Modify: `src/components/ratings/rating-summary.tsx`, `src/components/ratings/rate-button.tsx`, `src/components/ratings/rating-form.tsx` (repassar `revealed` no `onDone`)
- Modify: `src/app/(app)/restaurantes/[id]/page.tsx` (passar `pendingAuthors`)
- Create: `src/components/ratings/rating-summary.test.tsx`

**Interfaces:**
- Consumes: `RestaurantDetail.pendingAuthors`, `RatingFormState.revealed` (Task 2).
- Produces:
  - `RatingSummary` recebe a prop nova `pendingAuthors: Member[]`.
  - `RatingForm.onDone` passa a ser `(state: { revealed: boolean }) => void`.

Comportamento do `RatingSummary`:
- Cada linha de membro com nota mostra a nota em `text-lg font-semibold` com `style={{ color: author.color ?? "var(--primary)" }}` e uma barra de largura `score/5*100%` na mesma cor (`data-testid="member-bar"`).
- Para cada `pendingAuthors`, mostrar uma linha `data-testid="pending-author"` com o ponto de cor, o nome e o texto **"já avaliou · avalie para ver a nota"**. A nota do espaço mostra "–" enquanto houver nota escondida.
- No `RateButton`, quando `onDone` recebe `revealed: true`, mostrar acima do resumo, por 4 s ou até tocar, o bloco `role="status"` com o texto **"Notas reveladas!"**, usando a animação definida em "Decisões".

- [ ] **Step 1:** testes no `rating-summary.test.tsx`:
  - `mostra pendente sem nota`: com 0 ratings e `pendingAuthors=[user_b]`, aparecem o texto "já avaliou · avalie para ver a nota" e "–", e não aparece nenhum número.
  - `nota na cor do autor`: com o autor de cor `#ff0000`, a nota tem `style.color === "rgb(255, 0, 0)"` e a `member-bar` tem largura `"80%"` para a nota 4.
  - `sem cor usa --primary`: com `color: null`, `style.color` é `"var(--primary)"`.
  - `espaço com 1 membro`: com `memberCount=1`, 1 rating e `pendingAuthors=[]`, a nota aparece e não há `pending-author`.
- [ ] **Step 2:** teste no `rate-button` (no mesmo arquivo ou num novo `rate-button.test.tsx`): mockar `RatingForm` para chamar `onDone({revealed:true})` e esperar `getByRole("status")` com "Notas reveladas!".
- [ ] **Step 3:** rodar `npm test` → falham.
- [ ] **Step 4:** implementar.
- [ ] **Step 5:** `npm test`, `npm run lint` e `npm run typecheck` passam.
- [ ] **Step 6:** commit `feat: notas na cor de cada pessoa e revelação`.

### Task 4: Pódio no ranking

**Files:**
- Create: `src/components/restaurants/ranking-podium.tsx`, `src/components/restaurants/ranking-podium.test.tsx`
- Modify: `src/components/restaurants/ranking-list.tsx` (prop `start`), `src/components/restaurants/ranking-list.test.tsx`, `src/app/(app)/restaurantes/ranking/page.tsx`

**Interfaces:**
- Consumes: `RankedItem` (já existe), `formatScore`, `PlacePlaceholder`.
- Produces:
  - `RankingPodium({ items }: { items: RankedItem[] })`: recebe de 0 a 3 itens; com 0, renderiza `null`.
  - `RankingList({ items, start = 0 })`: a posição exibida passa a ser `start + offsets[g] + i + 1`. A mensagem de vazio só aparece quando `items.length === 0 && start === 0`.

Layout do pódio: três colunas, na ordem visual **2º · 1º · 3º**. O 1º fica mais alto (degrau `h-20`; 2º `h-14`; 3º `h-10`). O degrau usa `bg-primary/15` e o 1º usa `bg-primary/30`. Cada coluna, com `data-testid="podium-place"` e `data-position`, mostra a foto (`size-16 rounded-full`) ou o placeholder, o título truncado, a nota e um link para `/restaurantes/{id}`. A página renderiza `<RankingPodium items={items.slice(0,3)} />` e `<RankingList items={items.slice(3)} start={3} />`. O filtro por tag continua valendo para os dois.

- [ ] **Step 1:** testes:
  - `pódio ordena 2-1-3`: com 3 itens, os `podium-place` em ordem no DOM têm `data-position` `["2","1","3"]`.
  - `pódio com 1 item`: só um `podium-place`, com `data-position="1"`.
  - `pódio vazio`: `container` vazio.
  - `lista começa em start`: `RankingList` com `start={3}` e 1 item mostra o `ranking-position` "4".
  - `lista vazia com start não mostra convite`: `start={3}` e `items=[]` não mostram "Avalie um restaurante".
- [ ] **Step 2:** rodar `npm test` → falham.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run typecheck` e `npm run build` passam.
- [ ] **Step 5:** commit `feat: pódio dos 3 primeiros no ranking`.

### Task 5: Verificação no navegador e encerramento

- [ ] **Step 1:** `npm run dev` e, com duas contas (`user_a`/`user_b`) no mesmo espaço, conferir:
  - `user_b` avalia e `user_a` vê "já avaliou · avalie para ver a nota";
  - `user_a` avalia e aparece "Notas reveladas!" com as duas notas nas cores certas;
  - o pódio aparece em `/restaurantes/ranking`.
  
  Tirar um screenshot de cada tela.
- [ ] **Step 2:** registrar no `decisions.md` a entrada "05-experiencia-restaurantes", com a revelação derivada por item, o ranking só com o que eu avaliei e o pódio 2-1-3.
- [ ] **Step 3:** commit `docs: decisões da 05-experiencia-restaurantes`, push da branch (o merge é feito pelo usuário no GitHub) e voltar ao 00-princípios.

---

## Prompt para o fork

```
Leia o CLAUDE.md. Este chat é o fork 05-experiencia-restaurantes.
Crie a branch 05-experiencia-restaurantes a partir da main e execute o plano
docs/superpowers/plans/2026-12-06-05-experiencia-restaurantes.md com a skill
superpowers:executing-plans. A migration da Task 1 vai para o Supabase de produção
(npm run db:push); rode os testes de integração antes de seguir.
Ao terminar, registre no decisions.md e faça o merge na main.
```
