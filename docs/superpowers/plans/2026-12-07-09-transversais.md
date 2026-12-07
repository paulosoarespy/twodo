# 09 — Linha do tempo, decide por nós e match Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** três funções que cruzam todas as frentes:
- **Linha do tempo:** tudo o que o casal viveu, em ordem cronológica.
- **"Decide por nós":** sorteia um item de uma lista "quero".
- **Modo match:** cada um curte ou passa os itens "quero", e o app mostra os que os dois curtiram.

**Architecture:**
- **Linha do tempo:** lê os `entries` (com o item junto) e as viagens com data até hoje, junta tudo numa lista e pagina por data.
- **Decide por nós:** só no cliente, sobre a lista "quero" que a página já carregou. Não toca no banco.
- **Match:** uma tabela nova, `swipes`. A escolha do outro membro nunca chega ao cliente; só o resultado "deu match" sai do banco, por funções `security definer`.

**Tech Stack:** Next.js 16 (App Router, Server Actions), Supabase (RLS por `space_id`), shadcn/ui, Vitest, zod.

**Spec:** `briefing.md`, seção "Funções transversais". Decisões das etapas 06, 08a e 08b no `decisions.md`.

## Global Constraints
- Nunca nomes reais em código, seeds, testes ou commits (`user_a`, `user_b`).
- Toda tabela de conteúdo tem RLS por `space_id`; toda ação grava o autor.
- Cores de usuário só via `--primary` / `--primary-strong` / `--primary-soft` e `authorColor()`.
- Preferir shadcn/ui; responder e documentar em português.
- Next 16: consultar `node_modules/next/dist/docs/` antes de API nova.
- Desempenho da 07 não pode regredir: `guard` em paralelo com as consultas, `timed()` nas funções de lib, `loading.tsx` nas rotas novas, `getClaims` nas ações, sem N+1.
- "Hoje" sempre com `todayISO()` de `src/lib/format.ts` (fuso de São Paulo).
- Tipos de item: `restaurant`, `movie` e `experience`. Rotas: `kindPath(kind)` de `src/lib/revalidate.ts`. Rótulos: `kindLabels(kind)`.
- Barra de baixo continua com 5 itens. As novas telas entram pela home e por botões nas listas.

## Review Focus
1. **Match às cegas:**
   - a escolha do outro nunca aparece antes de eu escolher, nem pela API direta (select em `swipes` só devolve as minhas);
   - só o match (os dois curtiram) é revelado.
   - Teste de integração na Task 4.
2. **Item que deixa de ser "quero":**
   - quando o item vira feito ou é apagado, sai da fila e da lista de matches;
   - os swipes de item apagado somem (cascade).
   - Teste de integração na Task 4.
3. **Sorteio:**
   - com 1 item, sorteia sempre ele e não oferece "Sortear outro";
   - com 0, o botão não aparece;
   - "Sortear outro" nunca repete o item anterior enquanto houver outro.
   - Teste unitário na Task 3.
4. **Linha do tempo:**
   - registros do mesmo dia aparecem em ordem de `created_at` decrescente;
   - a página seguinte começa exatamente depois do último item, sem repetir nem pular registro com a mesma data.
   - O cursor é `(date, created_at, id)`. Teste unitário na Task 1.
5. **Viagem na linha do tempo:**
   - só entra viagem com ida até hoje, posicionada pela data de ida;
   - viagem sem data e viagem futura não entram.
   - Teste unitário na Task 1.

---

### Task 1: Dados da linha do tempo

**Files:**
- Create: `src/lib/timeline-rules.ts`, `src/lib/timeline-rules.test.ts`, `src/lib/timeline.ts`

**Interfaces:**
- Consumes: `timed`, `getSessionState` (membros), `todayISO`, `PHOTO_BUCKET`.
- Produces:
  - `type TimelineEvent =`
    - `{ type: "entry"; id: string; date: string; created_at: string; kind: ItemKind; item: { id: string; title: string; image_url: string | null }; author: Member; note: string | null; dish: string | null; negative: boolean; photo_url: string | null }`
    - `| { type: "trip"; id: string; date: string; created_at: string; destination: string; end_date: string | null }`
  - `type TimelineCursor = { date: string; created_at: string; id: string }`
  - `encodeCursor(c: TimelineCursor): string` e `decodeCursor(s: string | undefined): TimelineCursor | null`: base64url de JSON; um valor inválido vira `null`.
  - `mergeTimeline(entries: TimelineEvent[], trips: TimelineEvent[], limit: number): { events: TimelineEvent[]; next: TimelineCursor | null }`: ordena por `date` desc, depois `created_at` desc e depois `id` desc; corta em `limit`; `next` é o último evento quando sobrou algum.
  - `groupByMonth(events: TimelineEvent[]): { month: string; label: string; events: TimelineEvent[] }[]`, com `label` no formato `"dezembro de 2026"` (pt-BR).
  - `getTimeline(cursor: TimelineCursor | null, limit = 30): Promise<{ events: TimelineEvent[]; next: TimelineCursor | null }>`:
    - uma rodada em paralelo com três consultas:
      - `entries` com `select("*, item:items(id, kind, title, image_url)")`, aplicando o filtro de cursor em `or(...)` e `limit + 1`;
      - `trips` com `start_date <= todayISO()`, também com cursor e `limit + 1`;
      - a sessão, para os membros;
    - depois, as URLs assinadas das fotos num `createSignedUrls` só;
    - envolta em `timed("getTimeline")`.

- [ ] **Step 1: testes de regras**
  - **Ordem:** três registros, dois na mesma data com `created_at` diferentes, saem nesta ordem: data mais nova primeiro e, no empate, `created_at` mais novo.
  - **Paginação:** 35 eventos e `limit` 30 dão 30 eventos com `next` igual ao 30º. Ao filtrar a lista original pelo cursor e chamar de novo, vêm os 5 restantes, sem repetição e sem faltar nenhum.
  - **Viagem:** a viagem com ida em `2026-12-01` aparece entre um registro de `2026-12-02` e um de `2026-11-30`.
  - **Cursor:** `decodeCursor("lixo")` devolve `null`, e `decodeCursor(encodeCursor(c))` devolve `c`.
  - **Mês:** `groupByMonth` gera o rótulo "dezembro de 2026".
- [ ] **Step 2: rodar** `npm test -- timeline-rules` → FAIL.
- [ ] **Step 3: implementar** `timeline-rules.ts` (puro) e `timeline.ts`. O filtro do cursor no Supabase é `date.lt.<d>,and(date.eq.<d>,created_at.lt.<c>)`; para `trips`, usar `start_date` e `created_at`. O desempate por `id` fica no `mergeTimeline`.
- [ ] **Step 4: rodar** `npm test` → PASS.
- [ ] **Step 5: commit** — `git commit -m "feat: dados da linha do tempo"`

### Task 2: Tela da linha do tempo

**Files:**
- Create: `src/app/(app)/linha-do-tempo/page.tsx`, `loading.tsx`
- Create: `src/components/timeline/timeline-list.tsx`, `timeline-event.tsx` (+ `timeline-event.test.tsx`)
- Modify: `src/app/(app)/page.tsx` (home: card "Linha do tempo" com os 3 eventos mais recentes e o link "Ver tudo")

**Interfaces:**
- Consumes: Task 1.

- [ ] **Step 1: testes de componente** (`TimelineEvent`)
  - **Registro de filme:** mostra o ícone `Film`, o título com link para `/filmes/<id>`, "Sessão" e o avatar do autor com `authorColor`.
  - **Registro de restaurante negativo:** mostra o selo de negativo e o prato.
  - **Viagem:** mostra o ícone `Plane`, "Viagem para <destino>" e o link para `/viagens/<id>`.
  - **Foto:** quando há foto, mostra a miniatura com `alt` de `kindLabels(kind).photoAlt`.
- [ ] **Step 2: rodar** → FAIL.
- [ ] **Step 3: página `/linha-do-tempo`**
  - Usa `?antes=<cursor>`, com o `guard` em paralelo com `getTimeline`.
  - Mostra grupos por mês, com o título do mês fixo no topo enquanto rola (`sticky`).
  - O botão "Mais antigos" é um `Link` para o próximo cursor. É paginação simples, sem scroll infinito.
  - Estado vazio: "Nada por aqui ainda. Registrem uma visita, um filme ou uma experiência."
- [ ] **Step 4: home**
  - O card usa `getTimeline(null, 3)` dentro de um `Suspense` próprio, como o `MovieRecommendation`, para não atrasar a home.
  - Se não houver eventos, não mostrar o card.
- [ ] **Step 5: verificar**
  - `npm test`, `npm run typecheck` e `npm run lint` → verde.
  - No `npm run dev`, abrir a linha do tempo, conferir a ordem e o "Mais antigos".
- [ ] **Step 6: commit** — `git commit -m "feat: linha do tempo"`

### Task 3: Decide por nós

**Files:**
- Create: `src/lib/decide.ts`, `src/lib/decide.test.ts`
- Create: `src/components/decide/decide-button.tsx` (+ `decide-button.test.tsx`)
- Modify: as listas "quero":
  - `src/app/(app)/filmes/page.tsx` (lista `want`);
  - `src/app/(app)/restaurantes/page.tsx` (`want`, respeitando o filtro de tag ativo);
  - `src/app/(app)/experiencias/page.tsx` (`want`).

**Interfaces:**
- Produces:
  - `pickRandom<T extends { id: string }>(items: T[], excludeId: string | null, rand: () => number = Math.random): T | null`: devolve `null` com lista vazia; com 1 item, devolve esse item mesmo que ele seja o `excludeId`; com 2 ou mais, nunca devolve o `excludeId`.
  - `DecideButton({ items: { id: string; title: string; image_url: string | null; subtitle?: string | null }[]; kind: ItemKind })`: componente cliente.
    - Não renderiza com 0 itens.
    - Abre um `Dialog` com o sorteado: imagem, título e link "Ver" para `kindPath(kind)/<id>`.
    - Mostra "Sortear outro" só com 2 ou mais itens.
    - Animação curta de troca de 3 a 5 títulos em ~600 ms, que é pulada com `prefers-reduced-motion`.
    - Títulos do diálogo: "Filme para hoje" (filme), "Restaurante para hoje" (restaurante) e "Experiência sorteada" (experiência).

- [ ] **Step 1: testes**

```ts
const a = { id: "a" }, b = { id: "b" }, c = { id: "c" };
expect(pickRandom([], null)).toBeNull();
expect(pickRandom([a], "a")).toBe(a);
for (let i = 0; i < 50; i++) expect(pickRandom([a, b, c], "b")?.id).not.toBe("b");
expect(pickRandom([a, b, c], null, () => 0)).toBe(a);
expect(pickRandom([a, b, c], null, () => 0.99)).toBe(c);
```

  Os testes de componente cobrem:
  - com 0 itens, nada é renderizado;
  - com 1 item, o diálogo abre sem "Sortear outro";
  - com 3 itens, clicar em "Sortear outro" troca o título.
- [ ] **Step 2: rodar** → FAIL.
- [ ] **Step 3: implementar e colocar o botão** "Decide por nós" (ícone `Dices`) no topo das três listas "quero". Ele aparece só na aba "quero" e recebe os itens que a página já carregou, sem nova consulta.
- [ ] **Step 4: rodar** `npm test`, `npm run typecheck` → verde.
- [ ] **Step 5: commit** — `git commit -m "feat: decide por nós"`

### Task 4: Match no banco

**Files:**
- Create: `supabase/migrations/<timestamp>_swipes.sql` (`npm run db:new swipes`)
- Modify: `src/types/database.ts` (`npm run db:types`)
- Test: `tests/integration/swipes.test.ts`

**Interfaces:**
- Produces:
  - Tabela `public.swipes`:
    - colunas `item_id uuid → items on delete cascade`, `author_id uuid not null default auth.uid() → profiles on delete cascade`, `space_id uuid not null`, `choice text not null check (choice in ('like','pass'))`, `created_at`, `updated_at`;
    - chave primária `(item_id, author_id)`;
    - o trigger `swipes_set_space` (`security definer`) preenche `space_id` a partir do item.
  - RLS de `swipes`: `select`, `insert`, `update` e `delete` só para `author_id = auth.uid() and is_space_member(space_id)`. Ninguém lê a escolha do outro.
  - `public.swipe(p_item_id uuid, p_choice text) returns boolean` (`security definer`, `search_path = ''`):
    - faz upsert da minha escolha, com `author_id = auth.uid()`;
    - devolve `true` quando eu curti, o outro membro também curtiu e o item continua `want`;
    - gera `item_not_found` para item de outro espaço ou inexistente e `invalid_choice` para outra escolha.
  - `public.space_matches(p_kind text) returns setof public.items` (`security definer`, `stable`): itens do meu espaço com `status = 'want'` e `kind = p_kind`, curtidos por todos os membros, quando o espaço tem 2. Ordena pelo match mais recente, ou seja, o maior `created_at` entre os dois swipes.
  - `public.swipe_queue(p_kind text) returns setof public.items` (`security invoker`): itens `want` do meu espaço e do `kind` pedido, sem swipe meu, ordenados por `created_at`.
  - `revoke` de `public` e `anon` e `grant` para `authenticated` nas três funções.

- [ ] **Step 1: teste de integração** (`user_a` e `user_b` num espaço; `user_c` em outro)
  - **Curtir com o outro ainda sem escolha:** `user_a` curte o filme F e recebe `false`. `user_b`, ao fazer select em `swipes`, não vê a linha de `user_a`.
  - **Match:** `user_b` curte F e recebe `true`. `space_matches('movie')` traz F para os dois.
  - **Passar desfaz o match:** `user_b` troca para `pass` e F sai de `space_matches`.
  - **Fila:** `swipe_queue('movie')` de `user_a` não traz F; a de `user_b` também não, porque já fez swipe. Um filme G sem swipe aparece para os dois.
  - **Item feito:** F com match vira `done` (via registro) e sai de `space_matches`.
  - **Item apagado:** apagar o item some com os swipes dele.
  - **Outro espaço:** `user_c` chamando `swipe(F, 'like')` recebe `item_not_found`, e o `space_matches` dele vem vazio.
  - **Escolha inválida:** `swipe(F, 'talvez')` gera `invalid_choice`.
- [ ] **Step 2: rodar** `npm run test:integration -- swipes` → FAIL.
- [ ] **Step 3: migration**; aplicar com `npm run db:push` e depois `npm run db:types`.
- [ ] **Step 4: rodar** `npm run test:integration` inteiro → PASS.
- [ ] **Step 5: commit** — `git commit -m "feat: match no banco"`

### Task 5: Tela de match

**Files:**
- Create: `src/lib/match.ts`, `src/actions/match.ts`, `src/actions/match.test.ts`
- Create: `src/app/(app)/match/page.tsx`, `loading.tsx`
- Create: `src/components/match/swipe-deck.tsx`, `match-list.tsx` (+ `swipe-deck.test.tsx`)
- Modify: home (botão "Modo match") e as listas "quero" (link "Match" ao lado de "Decide por nós")

**Interfaces:**
- Consumes: Task 4.
- Produces:
  - `type MatchKind = "movie" | "restaurant" | "experience"`; `parseMatchKind(v): MatchKind`, com padrão `"movie"`.
  - `getSwipeQueue(kind: MatchKind): Promise<Item[]>` e `getMatches(kind: MatchKind): Promise<Item[]>`, envoltas em `timed()`.
  - `swipeItem(itemId: string, choice: "like" | "pass"): Promise<{ matched?: boolean; error?: string }>`: ação que chama a RPC `swipe` e revalida só `/match`.
  - `SwipeDeck({ items: Item[]; kind: MatchKind })`: componente cliente.
    - Mostra um card por vez, com imagem, título e subtítulo (ano e gêneros do filme; categoria do restaurante; local da experiência).
    - Botões "Passo" (`X`) e "Curti" (`Heart`), e teclas ← e →.
    - Avança sem esperar o servidor (`useOptimistic`); em erro, devolve o card e mostra a mensagem.
    - Com `matched: true`, abre o diálogo "Deu match!" com o título e o link "Ver".
    - Fim da fila: "Vocês já passaram por tudo. Novos itens aparecem aqui."
    - Arrastar o card é opcional e fica fora deste plano.

- [ ] **Step 1: testes**
  - **Ação:** com o mock do Supabase, a RPC devolvendo `true` faz `swipeItem` retornar `{ matched: true }`, e o erro `item_not_found` vira "Esse item não está mais na lista.".
  - **`SwipeDeck`:**
    - clicar em "Curti" chama a ação com `"like"` e mostra o próximo card;
    - a tecla ← chama a ação com `"pass"`;
    - quando a ação devolve `matched`, aparece "Deu match!";
    - na fila vazia, aparece o texto de fim.
- [ ] **Step 2: rodar** → FAIL.
- [ ] **Step 3: página `/match?tipo=movie|restaurant|experience`**
  - Abas por tipo, com os rótulos "Filmes", "Restaurantes" e "Experiências".
  - Duas seções: "Para escolher", com o `SwipeDeck`, e "Deu match", com a `MatchList` em cards que levam ao item.
  - O `guard`, a fila e os matches carregam em paralelo.
  - Se o espaço não tem o segundo membro, mostrar "O match precisa de duas pessoas. Convide alguém pela tela inicial." e não exibir o deck.
- [ ] **Step 4: entradas** — botão na home e link nas listas "quero", que levam a `/match?tipo=<kind>`.
- [ ] **Step 5: verificar**
  - `npm test`, `npm run typecheck`, `npm run lint` e `npm run build` → verde.
  - No `npm run dev`, curtir, passar e ver a fila andar.
- [ ] **Step 6: commit** — `git commit -m "feat: modo match"`

### Task 6: Fechamento

**Files:**
- Modify: `decisions.md`, `arquitetura.md` (rotas novas, `swipes` e funções), `briefing.md` (marcar a 09)

- [ ] **Step 1: `decisions.md`** — registrar:
  - linha do tempo com paginação por cursor e viagens pela data de ida;
  - sorteio só no cliente, sem histórico;
  - match às cegas por RPC, com a escolha do outro nunca exposta;
  - "passar" desfaz o match;
  - item feito ou apagado sai do match.
- [ ] **Step 2: testes finais** — `npm test`, `npm run test:integration` e `npm run build` → verde.
- [ ] **Step 3: PR** — push da branch `09-transversais` e `gh pr create`, com o que muda, os testes e o roteiro de teste manual (o match precisa das duas contas). Sem `Co-Authored-By` e sem "Generated with Claude Code". Não fazer merge.
