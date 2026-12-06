# 03a-restaurantes — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** guardar restaurantes no espaço: buscar no Google Places ou cadastrar à mão, separar em **Quero ir** / **Já fomos**, favoritar e registrar visitas (data, prato, comentário, ponto negativo, foto), cada uma com autor.

**Architecture:** tabelas `items` (única, com `kind`) e `entries`, ambas com RLS por `space_id`. Bucket privado `photos` no Storage com policy por membro. Busca e fotos do Google passam por Route Handlers em `/api/places/*` (a chave nunca vai ao cliente). Leitura em Server Components, escrita em Server Actions, guarda de rota com `guard(path)` como na 02.

**Tech Stack:** o da 02-auth + Google Places API (New) (`places:searchText` e `/{photo}/media`). Antes de escrever código Next, ler o guia relevante em `node_modules/next/dist/docs/` (ver `AGENTS.md`), especialmente cache (`cacheComponents` está ligado) e Route Handlers.

**Spec:** `briefing.md` (Frentes → Restaurantes), `arquitetura.md` (Modelo de dados, Busca externa), `decisions.md`

**Continua em:** `2026-12-05-03b-restaurantes.md` (avaliação, ranking, tags). Esta parte não cria `ratings` nem tags.

## Ordem de execução sem a chave do Places
A `GOOGLE_PLACES_API_KEY` só chega no fim. As Tasks 1–5 rodam sem ela: o código do Places é escrito e testado com `fetch` mockado, e sem a chave a busca responde 503 ("Busca indisponível agora. Cadastre manualmente."), o que já é o comportamento previsto. Toda verificação manual que depende da busca real fica para a **Task 6 (Chave do Places)**. O executor **não pede a chave antes da Task 6** e não para esperando o usuário nas Tasks 1–5.

## Global Constraints
- Branch **`03a-restaurantes`** a partir da `main`.
- Sem nomes reais em código, seeds, testes, commits ou docs (`user_a`, `user_b`).
- `GOOGLE_PLACES_API_KEY` só no servidor (`/api/places/*` e `lib/places.ts` com `import "server-only"`).
- Toda tabela com RLS por `space_id` via `is_space_member(space_id)` (já existe). Todo insert grava autor (`created_by` / `author_id = auth.uid()`, forçado por default + check na policy).
- `items.kind` aceita `'restaurant' | 'movie' | 'experience'`; `status` `'want' | 'done'`; `source` `'google' | 'manual'` (`'tmdb'` entra na etapa de filmes, mas já fica no check).
- Mesmo lugar do Google não entra duas vezes no espaço: `unique (space_id, kind, source, external_id)`; erro → "Esse restaurante já está na lista".
- Fotos: bucket privado `photos`, caminho `{space_id}/{item_id}/{uuid}.{ext}`, até **5 MB**, `image/jpeg|png|webp|heic`. Exibidas por URL assinada (1 h).
- Busca no Places: só ao enviar (botão ou Enter), mínimo **2** caracteres, `languageCode: "pt-BR"`, `regionCode: "BR"`, até **10** resultados, field mask `places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.photos,places.googleMapsUri,places.location`.
- Registrar uma visita num item `want` muda o item para `done`.
- Navegação inferior fixa com **Início** e **Restaurantes** (as próximas frentes entram nela).
- Textos em português.

## Review Focus
1. **Places fora do ar, cota estourada ou chave ausente** → busca mostra "Busca indisponível agora. Cadastre manualmente." e o cadastro manual continua funcionando. (Task 2)
2. **Mesmo restaurante adicionado duas vezes** (os dois membros ao mesmo tempo) → segundo recebe "Esse restaurante já está na lista", sem 500. (Tasks 1 e 3)
3. **Foto grande ou formato errado** → mensagem "Foto até 5 MB (JPG, PNG, WEBP ou HEIC)" e a visita não é salva pela metade. (Task 5)
4. **Membro de outro espaço tentando ler item, visita ou foto pelo id** → nada retornado; URL de foto de outro espaço não assina. (Task 1)
5. **Apagar o restaurante** → visitas e fotos do Storage somem junto. (Tasks 1 e 4)

---

### Task 1: Banco — `items`, `entries`, Storage e RLS

**Files:**
- Create: `supabase/migrations/<timestamp>_items_entries.sql`, `tests/integration/items.test.ts`
- Modify: `src/types/database.ts` (regenerado), `tests/integration/helpers.ts` (helper `createSpaceWith(a, b?)` se ainda não houver)

**Interfaces:**
- Produces (SQL):
  - `items(id uuid pk, space_id → spaces on delete cascade, kind, status default 'want', favorite bool default false, rewatch bool default false, source, external_id text null, title text not null check (length(trim(title)) between 1 and 120), image_url text null, metadata jsonb default '{}', tags text[] default '{}', created_by uuid default auth.uid() → profiles, created_at, updated_at)`; `unique (space_id, kind, source, external_id)`; índice `(space_id, kind, status)`.
  - `entries(id uuid pk, item_id → items on delete cascade, space_id → spaces (preenchido por trigger a partir do item), date date not null default current_date, author_id uuid default auth.uid(), note text null (≤ 1000), dish text null (≤ 120), negative bool default false, photo_path text null, created_at)`.
  - Trigger `after insert on entries`: se o item está `want`, vira `done`.
  - View `item_stats (item_id, visit_count, last_visit)` com `security_invoker = true`.
  - Policies: select/insert/update/delete em `items` e `entries` para `is_space_member(space_id)`; insert exige `created_by = auth.uid()` / `author_id = auth.uid()`; update/delete de `entries` só do autor.
  - Storage: bucket `photos` privado; policies em `storage.objects` para `bucket_id = 'photos' and is_space_member(((storage.foldername(name))[1])::uuid)`.
  - Trigger `after delete on items` que apaga `storage.objects` com prefixo `{space_id}/{item_id}/`.

- [ ] **Step 1:** `git checkout main && git pull && git checkout -b 03a-restaurantes`
- [ ] **Step 2: Testes que falham** — `items.test.ts` (user_a + user_b num espaço, user_c em outro):
  - user_a cria item restaurant manual → `created_by === user_a.id`, `status === "want"`
  - inserir item com `created_by` de user_b sendo user_a → erro
  - mesmo `(source:"google", external_id:"abc")` duas vezes → erro com código `23505`
  - user_b cria entry no item → item passa a `done`; `item_stats.visit_count === 1`
  - user_c: select do item por id → 0 linhas; insert de entry no item → erro
  - user_a tenta update na entry de user_b → 0 linhas afetadas
  - upload em `photos/{space}/{item}/x.jpg` por user_a → ok; `createSignedUrl` por user_c → erro
  - delete do item → entries somem e o objeto do Storage some
- [ ] **Step 3:** `npm run test:integration` → FAIL.
- [ ] **Step 4:** Escrever a migration, `npm run db:push`, `npm run db:types`.
- [ ] **Step 5:** `npm run test:integration && npm test && npm run typecheck` → PASS.
- [ ] **Step 6:** Commit `feat: tabelas items e entries com RLS e bucket de fotos`.

### Task 2: Proxy do Google Places

**Sem chave nesta task:** tudo testado com `fetch` mockado. A chave entra na Task 6.

**Files:**
- Create: `src/lib/places.ts`, `src/lib/places.test.ts`, `src/app/api/places/search/route.ts`, `src/app/api/places/photo/route.ts`, `src/app/api/places/search/route.test.ts`

**Interfaces:**
- Produces:
  - `type PlaceResult = { external_id: string; title: string; image_url: string | null; metadata: { address: string | null; google_rating: number | null; google_ratings_count: number | null; category: string | null; maps_url: string | null; lat: number | null; lng: number | null; photo_name: string | null } }`
  - `normalizePlace(raw: unknown): PlaceResult` — `image_url = photo_name ? "/api/places/photo?name=" + encodeURIComponent(photo_name) : null`.
  - `searchPlaces(query: string): Promise<PlaceResult[]>` (server-only; lança `PlacesUnavailableError` em chave ausente, rede ou status ≠ 200).
  - `GET /api/places/search?q=` → `200 { results: PlaceResult[] }`; `q` com menos de 2 caracteres → `400 { error: "Digite pelo menos 2 letras." }`; `PlacesUnavailableError` → `503 { error: "Busca indisponível agora. Cadastre manualmente." }`; sem login → `401`.
  - `GET /api/places/photo?name=places/…/photos/…` → valida que `name` casa `^places/[^/]+/photos/[^/]+$`, busca `…/media?maxWidthPx=800` e devolve a imagem com `Cache-Control: public, max-age=86400`; nome inválido → `400`.

- [ ] **Step 1: Testes que falham** — `places.test.ts`: `normalizePlace` com fixture (objeto com `id`, `displayName.text`, `formattedAddress`, `rating: 4.6`, `userRatingCount: 1200`, `primaryTypeDisplayName.text: "Restaurante italiano"`, `photos[0].name`) produz exatamente o `PlaceResult` esperado; sem `photos` → `image_url: null`; sem `rating` → `google_rating: null`. `route.test.ts` (com `fetch` e sessão mockados): `q=a` → 400; fetch rejeitando → 503 com a mensagem exata; sem sessão → 401.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar. `searchPlaces` usa `POST https://places.googleapis.com/v1/places:searchText` com headers `X-Goog-Api-Key` e `X-Goog-FieldMask` e o corpo das Global Constraints. Cache da busca por 1 h conforme a API de cache do Next 16 em uso.
- [ ] **Step 4:** `npm test && npm run typecheck` → PASS. Manual sem chave: `/api/places/search?q=pizza` logado responde 503 com a mensagem.
- [ ] **Step 5:** Commit `feat: proxy do Google Places para busca e fotos`.

### Task 3: Lista de restaurantes e adicionar

**Files:**
- Create: `src/app/restaurantes/page.tsx`, `src/app/restaurantes/novo/page.tsx`, `src/components/nav/bottom-nav.tsx`, `src/components/restaurants/restaurant-card.tsx`, `src/components/restaurants/place-search.tsx`, `src/components/restaurants/place-search.test.tsx`, `src/components/restaurants/manual-form.tsx`, `src/actions/items.ts`, `src/lib/items.ts`, `src/lib/items.test.ts`
- Modify: `src/app/(app)/page.tsx` e layout para incluir `BottomNav`; `src/lib/validation.ts` (schemas novos)
- Add shadcn: `tabs`, `badge`, `textarea`

**Interfaces:**
- Consumes: `PlaceResult` e `/api/places/search` (Task 2); `guard` (02).
- Produces:
  - `manualRestaurantSchema` (zod): `title` 1–120 após trim, `address` opcional ≤ 200, `category` opcional ≤ 60.
  - `itemErrorMessage(err: { code?: string; message: string }): string` em `lib/items.ts` — `23505` → "Esse restaurante já está na lista"; outro → "Algo deu errado. Tente de novo."
  - Server Actions: `addPlace(place: PlaceResult, status: "want" | "done")`, `addManualRestaurant(prev, formData)`, `toggleFavorite(itemId: string)` → `{ error?: string }`; sucesso redireciona para `/restaurantes/<id>` (adicionar) ou revalida (favorito).
  - `listRestaurants(status: "want" | "done")` (server) → itens com `visit_count` de `item_stats` e `favorite`, ordenados: favoritos primeiro, depois `last_visit` (done) ou `created_at` (want) desc.
  - Rotas: `/restaurantes?aba=quero` (padrão) e `?aba=fomos`; `/restaurantes/novo`.

- [ ] **Step 1: Testes que falham** — `items.test.ts`: os dois casos de `itemErrorMessage`; `manualRestaurantSchema` rejeita `"   "` e 121 caracteres. `place-search.test.tsx` (fetch mockado): digitar "a" e enviar mostra "Digite pelo menos 2 letras." sem chamar fetch; resposta 503 mostra a mensagem e o link "Cadastrar manualmente"; resposta com 2 resultados mostra 2 itens com nome, endereço e nota do Google.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar actions, `listRestaurants`, a página com as abas **Quero ir** / **Já fomos** (contagem em cada aba; card com foto, nome, categoria, nota do Google, nº de visitas e coração de favorito), estado vazio com botão "Adicionar restaurante", e `/restaurantes/novo` com busca + resultado com botões "Quero ir" / "Já fomos" + link para o formulário manual.
- [ ] **Step 4:** `BottomNav` com Início e Restaurantes, item ativo na cor `--primary`.
- [ ] **Step 5:** `npm test && npm run build` → PASS. Manual (sem chave): busca mostra "Busca indisponível agora. Cadastre manualmente."; cadastro manual adiciona, aparece na aba certa, favoritar funciona. A busca real é verificada na Task 6.
- [ ] **Step 6:** Commit `feat: lista de restaurantes com busca no Google e cadastro manual`.

### Task 4: Página do restaurante

**Files:**
- Create: `src/app/restaurantes/[id]/page.tsx`, `src/components/restaurants/restaurant-header.tsx`, `src/components/entries/entry-list.tsx`, `src/components/entries/entry-list.test.tsx`
- Modify: `src/actions/items.ts` (`setStatus`, `deleteItem`), `src/lib/items.ts` (`getRestaurant(id)`)
- Add shadcn: `alert-dialog`

**Interfaces:**
- Produces:
  - `getRestaurant(id: string)` → item + `visit_count` + entries (com autor: `display_name`, `icon`, `color` via `fetchMembers`) em ordem de data desc + URLs assinadas das fotos; id de outro espaço ou inexistente → `notFound()`.
  - Server Actions `setStatus(itemId, status)`, `deleteItem(itemId)` (redireciona para `/restaurantes`).
  - `EntryList` props `{ entries: EntryView[] }`, `EntryView = { id; date: string; dish: string | null; note: string | null; negative: boolean; photo_url: string | null; author: Member }`.

- [ ] **Step 1: Teste que falha** — `entry-list.test.tsx`: renderiza a data em `dd/mm/aaaa`, o prato, o nome e ícone do autor; o marcador do autor tem `style` com `background-color` igual à cor dele (não `--primary`); entry `negative` mostra o selo "Ponto negativo"; lista vazia mostra "Nenhuma visita ainda".
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar a página: cabeçalho (foto, nome, categoria, endereço com link para o Maps, nota do Google, "N visitas", favorito), botão "Registrar visita", lista de visitas, menu com "Mover para Quero ir/Já fomos" e "Apagar" (com confirmação "Apagar este restaurante e todas as visitas?").
- [ ] **Step 4:** `npm test && npm run build` → PASS.
- [ ] **Step 5:** Commit `feat: página do restaurante com visitas`.

### Task 5: Registrar visita com foto

**Files:**
- Create: `src/components/entries/entry-form.tsx`, `src/components/entries/entry-form.test.tsx`, `src/actions/entries.ts`, `src/lib/photos.ts`, `src/lib/photos.test.ts`
- Modify: `src/app/restaurantes/[id]/page.tsx`, `next.config.ts` (`serverActions.bodySizeLimit: "6mb"`)
- Add shadcn: `dialog` (ou `drawer`), `checkbox`

**Interfaces:**
- Produces:
  - `validatePhoto(file: File | null): string | null` — `null` se ok ou sem arquivo; senão "Foto até 5 MB (JPG, PNG, WEBP ou HEIC)".
  - `photoPath(spaceId, itemId, ext): string` → `${spaceId}/${itemId}/${crypto.randomUUID()}.${ext}`.
  - `entrySchema` (zod): `date` ISO não futura, `dish` ≤ 120, `note` ≤ 1000, `negative` boolean.
  - Server Actions `addEntry(itemId, prev, formData)`, `deleteEntry(entryId)` → `{ error?: string }`. `addEntry` valida tudo **antes** do upload; faz upload, insere a entry; se o insert falhar, remove o arquivo.

- [ ] **Step 1: Testes que falham** — `photos.test.ts`: arquivo de 5 MB + 1 byte → mensagem; `image/gif` → mensagem; `image/jpeg` de 1 MB → `null`; `null` → `null`; `photoPath("s","i","jpg")` casa `/^s\/i\/[0-9a-f-]{36}\.jpg$/`. `entry-form.test.tsx`: data vem preenchida com hoje; campos "Prato", "Comentário", "Foi uma experiência ruim" e "Foto"; data futura mostra "A data não pode ser no futuro".
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar formulário (abre em dialog/drawer na página do restaurante; `<input type="file" accept="image/*" capture>`), actions e utilitários. Autor pode apagar a própria visita (apaga a foto junto).
- [ ] **Step 4:** `npm test && npm run test:integration && npm run build` → PASS.
- [ ] **Step 5:** Commit `feat: registrar visita com prato, comentário e foto`.

### Task 6: Chave do Places

> **Substituída** pelo plano `2026-12-06-03-geoapify.md` (busca pelo Geoapify). Não executar esta task nem a 7; seguir aquele plano.

**Pré-requisito do usuário (só agora):** no Google Cloud, ativar **Places API (New)** (billing ativo), criar chave restrita a essa API, colocar `GOOGLE_PLACES_API_KEY` no `.env.local` e nas env vars da Vercel (Production e Preview). O executor passa o passo a passo e espera.

- [ ] **Step 1:** `curl` em `/api/places/search?q=pizza` logado → `200` com resultados; `/api/places/photo?name=<photo_name de um resultado>` → imagem.
- [ ] **Step 2:** Manual: buscar em `/restaurantes/novo`, adicionar em Quero ir e em Já fomos, foto do Google aparece no card; adicionar o mesmo lugar de novo mostra "Esse restaurante já está na lista".
- [ ] **Step 3:** Corrigir o que aparecer (normalização com dados reais, field mask) com teste de regressão e commit `fix: ...`.

### Task 7: Verificação, docs e merge

- [ ] **Step 1:** Manual com as duas contas: user_a busca e adiciona em Quero ir; user_b vê na lista, registra visita com foto do celular; item vai para Já fomos com "1 visita" e a visita aparece na cor de user_b; cadastro manual funciona; tentar adicionar o mesmo lugar de novo mostra a mensagem; apagar o restaurante some com visitas.
- [ ] **Step 2:** Atualizar `arquitetura.md` (rotas de restaurantes, `/api/places/*`, trigger want→done, `item_stats`) e registrar no `decisions.md` o que mudou.
- [ ] **Step 3:** Commit `docs: decisões e arquitetura da 03a`.
- [ ] **Step 4:** Com confirmação do usuário: push, conferir preview, merge na `main`, push, conferir produção. Voltar ao 00-princípios.
