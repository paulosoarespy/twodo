# 10 — Viagens: sugestões e meta de economia Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** fechar o que o briefing pede para viagens e ainda falta:
- sugestões de restaurantes e hotéis no destino;
- meta de economia, com valor-alvo, aportes por membro e gráfico de progresso.

Antes disso, corrigir o título do mês na linha do tempo.

**Architecture:**
- **Sugestões:** usam o provedor de lugares que já existe (`src/lib/places`). Ele ganha `nearby(destination, category)`.
  - O Geoapify geocodifica o destino e busca num raio.
  - O Google usa text search com "restaurantes em <destino>" e "hotéis em <destino>".
  - O cache fica no mesmo padrão de `places-cache.ts`.
- **Restaurante sugerido:** vira `item` (`addPlace`, "quero ir") e já fica ligado à viagem.
- **Hotel:** não vira item. É gravado na viagem como hospedagem escolhida (nome e link).
- **Meta:** o valor fica em `trips`. Os aportes ficam numa tabela nova, `trip_contributions`, com RLS por `space_id`.

**Tech Stack:** Next.js 16, Supabase, Geoapify / Google Places (só servidor), shadcn/ui, Vitest, zod.

**Spec:** `briefing.md` ("3. Experiências e viagens": sugestões automáticas de restaurantes e hotéis no destino; meta de economia) e as decisões da 08b e da 09 no `decisions.md`.

## Global Constraints
- **Segurança e autoria:**
  - nunca nomes reais em código, seeds, testes ou commits (`user_a`, `user_b`);
  - chaves de API só no servidor, com as variáveis `PLACES_PROVIDER`, `GEOAPIFY_API_KEY` e `GOOGLE_PLACES_API_KEY`;
  - RLS por `space_id`, e toda ação grava o autor.
- **Visual:** cores de usuário só via `--primary*` e `authorColor()`. O gráfico de aportes usa `authorColor()` de cada membro.
- **Padrões do projeto:** preferir shadcn/ui; documentar em português; consultar `node_modules/next/dist/docs/` antes de API nova.
- **Desempenho da 07 não pode regredir:**
  - `guard` em paralelo com as consultas;
  - `timed()` nas funções de lib;
  - `getClaims` nas ações.
  - As sugestões carregam num `Suspense` próprio e não atrasam o detalhe da viagem.
- **Dinheiro:** sempre em centavos (`integer`), com `parseBRL` e `formatBRL` de `src/lib/trip-rules.ts`.
- **Sem chave de lugares:** as sugestões somem em silêncio, e o resto da viagem funciona.

## Review Focus
1. **Destino que o provedor não acha** (ex.: "asdfgh"): mostra "Não achamos sugestões para esse destino." sem erro na página. Teste na Task 1.
2. **Restaurante sugerido que já está na lista do espaço:** é ligado à viagem sem duplicar o item. O conflito `23505` é tratado: busca o item existente e liga. Teste na Task 2.
3. **Aporte de outro membro:** só o autor apaga, e o banco recusa mesmo pela API direta. Teste de integração na Task 3.
4. **Meta já atingida:**
   - com aportes acima da meta, mostra "Meta atingida!" e a barra fica em 100%, sem passar disso;
   - sem meta, mostra só o total guardado.
   - Teste unitário na Task 3.
5. **Valores inválidos:** aporte zero, negativo ou "abc" mostra "Valor inválido."; meta vazia remove a meta (`null`). Teste na Task 3.

---

### Task 0: Título do mês na linha do tempo

Achado na validação da 09: o título aparece como "Dezembro De 2026", porque a classe `capitalize` põe maiúscula em cada palavra.

**Files:**
- Modify: `src/lib/timeline-rules.ts`: `groupByMonth` passa a devolver `label` com só a primeira letra maiúscula, `"Dezembro de 2026"`.
- Modify: `src/app/(app)/linha-do-tempo/page.tsx:26`: tirar `capitalize`.
- Test: `src/lib/timeline-rules.test.ts`

- [ ] **Step 1:** ajustar o teste de `groupByMonth` para esperar `"Dezembro de 2026"` e incluir `"Março de 2027"`.
- [ ] **Step 2:** rodar `npm test -- timeline-rules` → FAIL.
- [ ] **Step 3:** implementar: maiúscula só no primeiro caractere do texto do `Intl` e tirar o `capitalize` da página.
- [ ] **Step 4:** rodar `npm test` → PASS.
- [ ] **Step 5: commit** — `git commit -m "fix: título do mês na linha do tempo"`

### Task 1: Busca de lugares perto do destino

**Files:**
- Modify: `src/lib/places/types.ts`, `geoapify.ts`, `google.ts`, `index.ts` (+ testes de cada um)
- Modify: `src/lib/places-cache.ts` (chave `nearby:<provider>:<categoria>:<destino normalizado>`)

**Interfaces:**
- Produces:
  - `type NearbyCategory = "restaurant" | "hotel"`
  - `PlacesProvider.nearby(destination: string, category: NearbyCategory): Promise<PlaceResult[]>`, que devolve no máximo 8 resultados.
  - `searchNearby(destination: string, category: NearbyCategory): Promise<PlaceResult[]>` em `index.ts`, com cache e `timed("searchNearby")`. Devolve `[]` quando o destino tem menos de 2 caracteres ou o provedor não acha o lugar, e lança `PlacesUnavailableError` sem chave.
  - Geoapify:
    - `GET https://api.geoapify.com/v1/geocode/search?text=<dest>&limit=1&lang=pt&apiKey=…` pega `lon,lat` do primeiro resultado;
    - depois, `GET https://api.geoapify.com/v2/places?categories=<cat>&filter=circle:<lon>,<lat>,5000&bias=proximity:<lon>,<lat>&limit=8&lang=pt&apiKey=…`, com `cat` = `catering.restaurant` ou `accommodation.hotel`.
  - Google: o text search que já existe, com `"restaurantes em <dest>"` ou `"hotéis em <dest>"`.
  - `CATEGORY_LABELS` do Geoapify ganha `"accommodation.hotel": "Hotel"`.

- [ ] **Step 1: testes** (`fetch` mockado, padrão dos testes atuais):
  - Geoapify:
    - um geocode com 1 resultado mais `places` com 2 resultados devolve 2 `PlaceResult` e chama a URL com `filter=circle:` usando a lon/lat do geocode;
    - um geocode sem resultado devolve `[]` e não chama `places`;
    - um hotel vem com `category: "Hotel"`.
  - Google: a query usa `"hotéis em Lisboa"`.
  - `searchNearby("a", "hotel")` devolve `[]` sem chamar o `fetch`.
  - Na segunda chamada igual, o resultado vem do cache.
- [ ] **Step 2:** rodar → FAIL. **Step 3:** implementar. **Step 4:** rodar `npm test` → PASS.
- [ ] **Step 5: commit** — `git commit -m "feat: busca de lugares perto do destino"`

### Task 2: Sugestões na viagem

**Files:**
- Create: `supabase/migrations/<timestamp>_trip_lodging.sql` (colunas `lodging_name text check <= 120`, `lodging_url text check <= 500`, as duas `null` por padrão)
- Modify: `src/types/database.ts` (`npm run db:types`)
- Modify: `src/actions/trips.ts`, `src/actions/trips.test.ts`
- Create: `src/components/trips/trip-suggestions.tsx` (componente servidor que busca) e `suggestion-card.tsx` (cliente, + teste)
- Modify: `src/app/(app)/viagens/[id]/page.tsx` (seção "Sugestões no destino" em `Suspense` próprio, com fallback em esqueleto) e o cabeçalho (mostra a hospedagem escolhida com link)

**Interfaces:**
- Consumes: `searchNearby` (Task 1), `addPlace` e `linkItem`.
- Produces:
  - `addSuggestedRestaurant(tripId: string, place: PlaceResult): Promise<{ error?: string }>`:
    - valida com `placeInputSchema`;
    - insere o item `want`;
    - no conflito `23505`, busca o item existente por `(source, external_id)`;
    - liga o item à viagem, e se ele já estiver ligado não dá erro.
  - `chooseLodging(tripId: string, place: PlaceResult | null): Promise<{ error?: string }>`: grava `lodging_name` e `lodging_url` (o `maps_url` do lugar), ou limpa os dois quando `place` é `null`.
  - `TripSuggestions({ trip }: { trip: TripDetail })`:
    - duas abas, "Restaurantes" e "Hotéis";
    - cada card mostra título, categoria, endereço e link "Ver no mapa";
    - ação do restaurante: "Adicionar à viagem", que vira "Na viagem" quando o `external_id` já está nos restaurantes da viagem;
    - ação do hotel: "Escolher hospedagem", que vira "Escolhida" quando o nome bate com `lodging_name`;
    - sem resultado: "Não achamos sugestões para esse destino.";
    - sem chave: a seção não é renderizada;
    - o rodapé mostra `placesAttribution()`.

- [ ] **Step 1: testes**
  - **Ação, restaurante novo:** `addSuggestedRestaurant` insere o item e liga.
  - **Ação, restaurante já existente:** com `23505`, busca o item existente e liga, sem inserir de novo.
  - **Ação, hospedagem:** `chooseLodging(id, null)` grava `{ lodging_name: null, lodging_url: null }`.
  - **Componente:** o `SuggestionCard` de restaurante já ligado mostra "Na viagem" desabilitado.
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3: migration**: aplicar com `npm run db:push` e depois `npm run db:types`.
- [ ] **Step 4: implementar** e rodar `npm test`, `npm run typecheck` → verde.
- [ ] **Step 5: commit** — `git commit -m "feat: sugestões de restaurantes e hotéis no destino"`

### Task 3: Meta de economia

**Files:**
- Create: `supabase/migrations/<timestamp>_trip_savings.sql`
- Modify: `src/types/database.ts`
- Create: `src/lib/savings.ts`, `src/lib/savings.test.ts`, `src/actions/savings.ts`, `src/actions/savings.test.ts`
- Create: `src/components/trips/savings-card.tsx`, `savings-bar.tsx`, `contribution-form.tsx` (+ `savings-card.test.tsx`)
- Modify: `src/lib/trips.ts` (`getTripDetail` traz os aportes na mesma rodada paralela), `src/app/(app)/viagens/[id]/page.tsx`, `src/components/trips/trip-form.tsx` (campo "Meta de economia (R$)")
- Test: `tests/integration/trip-savings.test.ts`

**Interfaces:**
- Produces:
  - Coluna `trips.savings_goal_cents integer check (savings_goal_cents > 0)`, que pode ser `null`.
  - Tabela `public.trip_contributions`:
    - colunas: `id uuid pk`, `trip_id → trips on delete cascade`, `space_id uuid not null` (vem da viagem, por trigger `security definer`), `author_id uuid not null default auth.uid() → profiles`, `amount_cents integer not null check (> 0)`, `date date not null default current_date`, `note text check <= 200`, `created_at`;
    - RLS: membros veem; insert exige membro e `author_id = auth.uid()`; delete só pelo autor.
  - `type Contribution = { id: string; author: Member; amount_cents: number; date: string; note: string | null }`
  - `savingsSummary(goal: number | null, contributions: { author_id: string; amount_cents: number }[], members: Member[]): { total: number; goal: number | null; percent: number | null; reached: boolean; byMember: { member: Member; total: number; percent: number }[] }`:
    - `percent` fica limitado a 100;
    - em `byMember`, o percentual de cada um é sobre a meta, ou sobre o total quando não há meta;
    - membros sem aporte entram com 0.
  - `contributionSchema` (zod):
    - `amount`: passa por `parseBRL` e precisa ser maior que 0; senão dá "Valor inválido.";
    - `date`: obrigatória e não pode passar de hoje (`todayISO()`); senão dá "A data não pode ser no futuro.";
    - `note`: até 200 caracteres.
  - O `tripSchema` ganha `savings_goal` (opcional, via `parseBRL`; zero conta como inválido).
  - `addContribution(tripId: string, _prev: FormState, formData: FormData): Promise<FormState>` e `deleteContribution(id: string): Promise<{ error?: string }>`.
  - `SavingsCard`:
    - mostra "Guardado R$ X de R$ Y" e a barra empilhada por membro (`SavingsBar`, segmentos com `authorColor()` e `aria-label` com valor e percentual de cada um);
    - legenda com avatar, nome e total de cada membro;
    - lista dos aportes mais recentes (5, com "Ver todos" expandindo), cada um com botão de apagar só nos próprios;
    - formulário "Guardar dinheiro".
    - Sem meta: o título é "Quanto guardamos" e não há percentual. Meta atingida: o selo "Meta atingida!".

- [ ] **Step 1: testes unitários**

```ts
const m = [{ id: "a" }, { id: "b" }] as Member[];
expect(savingsSummary(100000, [{ author_id: "a", amount_cents: 30000 }, { author_id: "b", amount_cents: 20000 }], m))
  .toMatchObject({ total: 50000, percent: 50, reached: false });
expect(savingsSummary(100000, [{ author_id: "a", amount_cents: 150000 }], m))
  .toMatchObject({ percent: 100, reached: true });
expect(savingsSummary(null, [{ author_id: "a", amount_cents: 1000 }], m))
  .toMatchObject({ goal: null, percent: null, total: 1000 });
expect(savingsSummary(100000, [], m).byMember.map((x) => x.total)).toEqual([0, 0]);
```

  Mais os testes do `contributionSchema`:
  - "0", "-5" e "abc" dão "Valor inválido.";
  - uma data de amanhã dá "A data não pode ser no futuro.".
- [ ] **Step 2: teste de integração** (`user_a` e `user_b` no mesmo espaço, `user_c` em outro):
  - `user_a` adiciona um aporte e `user_b` vê;
  - `user_b` tenta apagar o aporte de `user_a` e nada é apagado;
  - `user_c` não vê o aporte nem consegue inserir na viagem;
  - `amount_cents` igual a 0 dá erro de check;
  - apagar a viagem apaga os aportes.
- [ ] **Step 3:** rodar os dois → FAIL.
- [ ] **Step 4: migration**: aplicar com `npm run db:push` e depois `npm run db:types`; implementar.
- [ ] **Step 5:** rodar `npm test` e `npm run test:integration` → PASS.
- [ ] **Step 6: teste de componente**:
  - o `SavingsCard` com meta mostra "Guardado R$ 500,00 de R$ 1.000,00" e 50%;
  - aporte de outro membro sem botão de apagar;
  - sem meta, mostra "Quanto guardamos".
- [ ] **Step 7: verificação final**:
  - `npm test`, `npm run typecheck`, `npm run lint` e `npm run build` → verde;
  - no `npm run dev`, definir a meta na edição, guardar dois aportes, ver a barra, apagar um e chegar a 100%.
- [ ] **Step 8: commit** — `git commit -m "feat: meta de economia da viagem"`

### Task 4: Fechamento

**Files:**
- Modify: `decisions.md`, `arquitetura.md` (`nearby`, `trip_contributions`, colunas novas), `briefing.md` (marcar o que foi entregue)

- [ ] **Step 1:** registrar no `decisions.md`:
  - hotel como hospedagem escolhida na viagem, e não como item;
  - restaurante sugerido vira item "quero ir" ligado à viagem;
  - raio de 5 km no Geoapify;
  - meta em centavos com aportes por membro;
  - só o autor apaga o próprio aporte.
- [ ] **Step 2:** rodar `npm test`, `npm run test:integration` e `npm run build` → verde.
- [ ] **Step 3:** push da branch `10-viagens-extras` e `gh pr create` com o que muda, os testes e o roteiro de teste manual. Sem `Co-Authored-By` e sem "Generated with Claude Code". Não fazer merge.
