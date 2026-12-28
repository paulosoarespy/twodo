# TwoDo — Arquitetura

## Stack
| Camada | Escolha | Por quê |
|---|---|---|
| Front + back | **Next.js 16 (App Router, Turbopack) + TypeScript** | Server Components e Route Handlers num projeto só |
| UI | **Tailwind CSS + shadcn/ui** | Componentes prontos, fácil de tematizar via CSS variables |
| Banco / Auth / Storage | **Supabase** (Postgres + RLS + Auth Google + Storage) | Tudo integrado, RLS garante isolamento por espaço |
| Hospedagem | **Vercel** | Deploy contínuo a partir do GitHub |
| PWA | `manifest.webmanifest` + service worker (`@serwist/turbopack`, rota `/serwist/sw.js`) | Instalar na tela inicial do iPhone |
| Gráficos | Recharts | Meta de economia |
| APIs externas | **TMDB** (filmes), **Geoapify** (restaurantes, padrão) ou **Google Places** (por `PLACES_PROVIDER`) | Dados sem cadastro manual |

## Visão geral

```mermaid
flowchart TB
    subgraph Cliente["iPhone (PWA)"]
        UI["Next.js UI<br/>shadcn + Tailwind<br/>tema = cor do usuário"]
    end

    subgraph Vercel
        SC["Server Components<br/>(leitura)"]
        SA["Server Actions<br/>(escrita)"]
        RH["Route Handlers /api<br/>proxy TMDB e Places"]
    end

    subgraph Supabase
        AUTH["Auth (Google)"]
        DB[("Postgres + RLS")]
        ST["Storage (fotos)"]
    end

    TMDB["TMDB API"]
    PLACES["Geoapify ou Google Places"]

    UI --> SC
    UI --> SA
    UI --> RH
    UI -- login --> AUTH
    SC --> DB
    SA --> DB
    SA --> ST
    RH --> TMDB
    RH --> PLACES
    AUTH --> DB
```

**Regra:** chaves de API (TMDB, Places, service role) **nunca** vão pro cliente. O cliente chama `/api/*`, que chama as APIs externas no servidor e faz cache.

## Modelo de dados

### Conceito central: espaço
Um **space** é o "casal". Tem até 2 membros. Todo conteúdo pertence a um space, e o RLS só deixa ler/escrever quem é membro.

```mermaid
erDiagram
    profiles ||--o{ space_members : "participa"
    spaces ||--o{ space_members : "tem"
    spaces ||--o{ items : "contém"
    items ||--o{ entries : "registros"
    entries ||--o{ entry_notes : "comentários"
    entries ||--o{ entry_photos : "fotos"
    items ||--o{ ratings : "notas"
    spaces ||--o{ trips : "viagens"
    trips ||--o{ trip_contributions : "aportes"
    trips ||--o{ trip_items : "planeja"
    items ||--o{ trip_items : ""
```

### Tabelas
- **profiles** — `id` (= auth.users.id), `display_name`, `shape` (forma do personagem: `hexagono`, `flor`, `circulo`, `quadrado`, `triangulo`, `gota`), `color` (hex da paleta da marca), `onboarded_at`, `avatar_kind` (`shape` | `photo`), `avatar_url` (foto do Google ou do bucket `avatars`)
- **spaces** — `id`, `name`, `invite_code`, `created_at`
- **space_members** — `space_id`, `user_id`, `joined_at` (máx. 2 por space, garantido por trigger; `unique(user_id)`: um espaço por pessoa no MVP). Criar e entrar só pelas funções `create_space()` / `join_space(code)`
- **items** — tabela única para tudo que pode ser guardado:
  - `id`, `space_id`, `kind` (`restaurant` | `movie` | `experience`), `status` (`want` | `done`), `favorite`, `rewatch`
  - `source` (`tmdb` | `google` | `geoapify` | `manual`), `external_id`, `title`, `image_url`, `metadata` (jsonb: sinopse, gênero, endereço, nota pública...)
  - `tags` (text[]), `created_by`, `created_at`
- **entries** — visita / sessão / vez que fez, do casal: `item_id`, `date`, `author_id` (quem registrou), `negative` (bool). As colunas antigas `note`, `dish` e `photo_path` ficam só até a limpeza depois do merge da 14c (o gatilho `entries_legacy_sync` copia o que o app antigo gravar nelas).
- **entry_notes** — um comentário por pessoa por visita (`unique (entry_id, author_id)`): `note` (≤ 1000), `dish` (≤ 120, restaurante). Grava só pela função `save_entry_note(entry, note, dish)` (cria, edita ou, vazio, apaga o da pessoa logada).
- **entry_photos** — várias fotos por visita, cada uma com autor: `path` (bucket `photos`, `<space>/<item>/<visita>/<uuid>.webp`). Até 10 por pessoa por visita (gatilho `too_many_photos`). Cada um apaga só as próprias. A visita só é apagada por quem registrou e sem comentário nem foto de outro membro atual (`entry_has_partner_content`).
- **ratings** — `item_id`, `author_id`, `criteria` (jsonb: `{ambiente, comida, atendimento, consistencia}` em restaurante, `{fotografia, musica, suspense?, atores, plot_twist?}` em filme, `{nota}` em experiência e nos filmes avaliados antes da 15)
- **trips** — `space_id`, `destination`, `start_date`, `end_date`, `lodging_cost_cents`, `lodging_name`, `lodging_url`, `savings_goal_cents`
- **trip_contributions** — `trip_id`, `author_id`, `amount_cents`, `date`, `note` (aportes da meta de economia)
- **trip_items** — `trip_id`, `item_id` (restaurantes/experiências desejados no destino)
- **savings_deposits** — `trip_id`, `author_id`, `amount`, `date`
- **swipes** (match) — `item_id`, `author_id`, `choice` (`like` | `pass`)
- **match_seen** — `item_id`, `user_id`: quem já viu a comemoração de qual match (14b). Zerado no espaço quando alguém sai.

**Por que `items` único com `kind`:** nova frente (ex.: `book`) = novo valor de `kind` + componente de UI. Sem tabela nova, sem migração estrutural. Dados específicos ficam em `metadata`.

**Regras de negócio no banco:**
- Consistência só pode ser avaliada com ≥ 3 `entries` no item (view `item_stats` expõe `visit_count`; a validação fica na Server Action).
- Linha do tempo = view que une `entries` + itens `done` + `savings_deposits`, ordenada por data.

### RLS (padrão para todas as tabelas de conteúdo)
```sql
create policy "membros do space" on items
  for all using (
    space_id in (select space_id from space_members where user_id = auth.uid())
  );
```

## Fluxos principais

### Login, onboarding e espaço
```mermaid
flowchart LR
    A[Login Google] --> B{profile.onboarded_at?}
    B -- não --> C[Onboarding<br/>nome, personagem, cor]
    C --> D{tem space?}
    B -- sim --> D
    D -- não --> E[Criar space<br/>ou entrar com código]
    D -- sim --> F[Home]
    E --> F
```

### Rotas e guarda (02-auth)
`/login`, `/auth/callback`, `/onboarding`, `/espaco`, `/convite/[code]`, `/`. Cada página chama `guard(path)` (`src/lib/redirect-if-needed.ts`) dentro de `<Suspense>`; a regra fica em `resolveDestination()` (`src/lib/routing.ts`). `next` só aceita caminhos internos (`safeNext`).

Funções do banco (`security definer`): `create_space(p_name)`, `join_space(p_code)` (erros `already_member`, `space_full`, `invite_not_found`), `invite_preview(p_code)` (nome, forma, cor de quem convidou e se o espaço está completo).

### Tema por usuário
1. A cor fica em `profiles.color`.
2. O layout raiz renderiza `<ThemeStyle />` dentro de `<Suspense>`, que injeta `<style>:root{--user-50…700;--primary;--primary-soft;--primary-strong;--ring}</style>` com a escala da cor do profile (`userThemeStyle()` em `src/lib/theme.ts`, mesma mistura com branco/preto do Figma). Fica em Suspense porque `cacheComponents` exige dados de sessão fora do shell estático.
3. Tokens da marca em `src/styles/tokens.css` (cópia de `docs/brand/tokens.css`), mapeados no `@theme` do `globals.css` (`bg-primary-soft`, `text-primary-strong`, `bg-neutro-100`, `font-serif`…). Tema claro fixo até existirem tokens escuros.
4. Texto sobre `--primary` é sempre branco (regra da marca, inclusive amarelo e ciano).
5. Conteúdo de outro autor usa a cor **dele** (`authorColor()`), não a do usuário logado.
6. Personagens: `<Avatar>`, `<PairMark>` e `<Wordmark>` em `src/components/brand/`, formas em `src/lib/avatar-shapes.ts`.

### Busca externa
`UI → /api/movies/search?q=` → TMDB → resposta normalizada `{external_id, title, image_url, metadata}` → usuário escolhe → Server Action cria `item`.
Mesmo padrão para `/api/places/search` e `/api/places/nearby` (sugestões da viagem).

### Filmes (06)
- `src/lib/tmdb.ts` (`server-only`): cliente do TMDB com o token v4 em `TMDB_API_KEY`, `language=pt-BR`, `region=BR`, timeout de 5 s. Pôster `https://image.tmdb.org/t/p/w342…` (liberado em `images.remotePatterns`). Tipos para o cliente em `src/lib/movie-types.ts`.
- `src/lib/tmdb-cache.ts`: busca 1 h; detalhes, tendências e descoberta por gênero 1 dia; falha vira `{ ok: false }`.
- `/api/movies/search?q=` → 401 sem login, 400 com menos de 2 letras, 503 sem chave/TMDB fora (a UI abre o cadastro manual).
- `addMovie(tmdbId, status)` recebe só o id; título, pôster e metadata vêm do TMDB no servidor. `metadata`: `year`, `overview`, `genres`, `genre_ids`, `tmdb_rating` (0–10), `runtime`, `original_title`.
- Listas: Quero assistir (`status = want`), Assistidos (`done`), Rever (`rewatch`), Favoritos (`favorite`). Assistir = `entries`; nota = `ratings`, às cegas, pela média dos critérios (`filmScore`); suspense e plot twist podem ser "não se aplica" (chave ausente, fora da média). Notas antigas `{nota}` continuam valendo. `ratings_validate` valida por `kind`.
- A nota de vocês no card só aparece quando todos que avaliaram estão visíveis (`blindMovieScore` + `rating_authors`).
- Recomendação na home ("Filme para hoje"): gêneros dos favoritos do espaço → `/discover/movie`, senão `/trending/movie/week`; exclui filmes do TMDB já no espaço, filmes com o mesmo título normalizado (pega os manuais) e sem pôster; escolha estável por `space_id + dia` (a mesma para os dois). Sem sugestão, o card não aparece.
- Ações compartilhadas (`items`, `entries`, `ratings`, `tags`) revalidam a frente pelo `kind` (`src/lib/revalidate.ts`).

### Busca de lugares por provedor
- `src/lib/places/`: `types.ts` (contrato `PlacesProvider` e `PlaceResult`, sem `server-only`, só tipos para o cliente), `geoapify.ts`, `google.ts`, `index.ts` (`getPlacesProvider()`, `searchPlaces()`, `placesAttribution()`).
- `PLACES_PROVIDER` escolhe o provedor: `geoapify` (padrão) ou `google`. Valor inválido ou chave ausente → `/api/places/search` responde 503 e a UI oferece o cadastro manual.
- `PLACES_BIAS` (`"<lon>,<lat>"`, opcional) prioriza resultados perto da cidade do espaço. Fica só no ambiente, nunca no código.
- Geoapify (dados do OpenStreetMap) não tem foto nem nota pública: `image_url` nulo (placeholder na UI), nota do Google digitada à mão em `metadata.google_rating`, crédito "Dados © OpenStreetMap" na busca. A cobertura do OpenStreetMap em cidades menores pode ser pequena.
- O cache da busca (1 h) usa o provedor na chave, então trocar `PLACES_PROVIDER` não mistura resultados.
- Um mesmo lugar adicionado pelos dois provedores vira dois itens (a unicidade é por `source`).

#### Voltar ao Google
1. Ativar a Places API (New) no Google Cloud e criar a chave restrita a ela.
2. Na Vercel (e no `.env.local`): `GOOGLE_PLACES_API_KEY=<chave>` e `PLACES_PROVIDER=google`.
3. Fazer um novo deploy.

Restaurantes já salvos via Geoapify continuam sem foto e sem nota automática. "Vincular ao Google" (buscar o lugar no Google e completar o item) fica como tarefa futura.

## Estrutura de pastas
```
twodo/
├── CLAUDE.md
├── briefing.md
├── arquitetura.md
├── decisions.md
├── supabase/
│   └── migrations/          # SQL versionado
├── public/                  # ícones PWA, manifest
└── src/
    ├── app/
    │   ├── (auth)/login/
    │   ├── onboarding/
    │   ├── (app)/
    │   │   ├── layout.tsx   # injeta tema do usuário
    │   │   ├── page.tsx     # home + recomendação
    │   │   ├── restaurantes/
    │   │   ├── filmes/
    │   │   ├── experiencias/   # lista, nova, [id] (08a)
    │   │   ├── viagens/        # lista, nova, [id], [id]/editar (08b)
    │   │   └── linha-do-tempo/
    │   └── api/
    │       ├── movies/
    │       └── places/
    ├── components/
    │   ├── ui/              # shadcn
    │   └── <frente>/        # componentes por frente
    ├── lib/
    │   ├── supabase/        # clients server/browser
    │   ├── tmdb.ts
    │   ├── places/          # provedores de busca (geoapify, google)
    │   └── theme.ts         # paleta, escala da cor → CSS variables, authorColor
    ├── actions/             # Server Actions por domínio
    └── types/               # tipos gerados do Supabase
```

## Convenções
- Sessão do Supabase renovada em `src/proxy.ts` (no Next 16, `middleware` virou `proxy`) com `auth.getClaims()`, que valida o JWT localmente (chaves ES256 do projeto) e só vai ao Supabase para renovar o token.
- `getSessionState()` (`src/lib/profile.ts`, `cache` por requisição) = `getClaims()` + uma chamada `rpc("session_state")` (perfil, espaço e membros, `security invoker`). Páginas rodam o `guard` em paralelo com as próprias consultas; o RLS limita os dados e o `guard` decide o redirecionamento.
- Funções da Vercel em `gru1` (São Paulo, `vercel.json`), junto do Supabase (`sa-east-1`).
- Telas em `(app)` têm esqueleto de carregamento (`loading.tsx` e fallback do `<Suspense>`, `src/components/page-skeletons.tsx`).
- `PERF_LOG=1` liga o log de tempo por etapa (`timed()` em `src/lib/timing.ts`); medições em `docs/performance.md`.
- Leitura em Server Components; escrita em Server Actions; nada de chamar o Supabase com service role no cliente.
- Tipos do banco gerados com `supabase gen types`.
- Fotos no bucket `photos/{space_id}/{item_id}/...`, com policy de Storage por membro do space.
- Foto de perfil no bucket público `avatars/{user_id}/avatar.webp` (256 px); cada um só escreve na própria pasta.
- Autor nulo ou fora de `space_members` = **ex-membro** (`authorOf`, `memberColor` em `lib/members.ts`): cinza, sem nome. Apagar a conta zera `created_by`/`author_id` (`on delete set null`); swipes vão junto.
- `leave_space(p_user, p_copy)`: sair, remover o par (só a dona, `spaces.created_by`) e apagar a conta (sem cópia, só service role) numa transação. Quem sai leva cópia do que criou para um espaço novo; fotos copiadas pela Server Action com o client admin.
- Aviso de atualização: `useUpdateAvailable()` (`src/lib/app-update.ts`) compara `APP_VERSION` do build com `/api/version` ao abrir e ao voltar para o app; `UpdateBanner` na Home e `UpdateSection` em Ajustes.
- Variáveis de ambiente em `.env.local` (nunca commitadas); `.env.example` no repo.
- Nada de nomes reais no código, seeds ou docs: usar `user_a` / `user_b`.

## Rótulos por tipo de item
Textos que mudam entre restaurante, filme e experiência (botão de registrar, apagar, estado vazio, data, alt da foto, duplicado) vêm de `kindLabels(kind)` em `src/lib/kind-labels.ts`. Componentes de `entries` recebem `kind`. Experiência usa a nota única `{nota}` 1–5; filme usa critérios desde a 15.

## Viagens (08b)
- `trips` (destino, ida, volta, `lodging_cost_cents`, notas) e `trip_items` (viagem ↔ item), ambas com RLS por `space_id`. Viagem não é `item`: não tem registro, nota nem quero/feito.
- O trigger `trip_items_validate` copia o `space_id` da viagem e recusa item de outro espaço (`item_not_in_space`) ou que não seja restaurante/experiência (`invalid_trip_item`). Apagar viagem mantém os itens; apagar item some com o vínculo.
- Fase pelas datas no fuso de São Paulo (`tripPhase` em `src/lib/trip-rules.ts`): Sem data, Planejada, Acontecendo, Já fomos. Só a ida = viagem de um dia.
- Restaurante e experiência mostram "Na viagem: <destino>" (`tripsForItem`).
- **Sugestões no destino (10):** `PlacesProvider.nearby(destino, "restaurant" | "hotel")`, até 8 resultados. Geoapify geocodifica o destino (sem filtro de país) e busca num raio de 5 km (`catering.restaurant` / `accommodation.hotel`); Google usa text search "restaurantes em …" / "hotéis em …". Cache de 1 hora em `cachedSearchNearby` (`places-cache.ts`). `TripSuggestions` carrega num `Suspense` próprio e some sem chave. Restaurante sugerido vira item "quero ir" ligado à viagem (`addSuggestedRestaurant`, reaproveita o existente no `23505`); hotel vira a hospedagem da viagem (`chooseLodging`, link validado por `placeInputSchema`).
- **Meta de economia (10):** `trips.savings_goal_cents` e `trip_contributions` (RLS: membros veem e inserem como autor; só o autor apaga; trigger copia o `space_id` da viagem). `savingsSummary` em `src/lib/savings.ts` calcula total, percentual (até 100) e a parte de cada membro; a barra empilhada usa `authorColor()`.

## Registro automático ao marcar como feito
O trigger `items_done_entry` cria um registro de hoje (São Paulo) quando um item fica `done` sem nenhum registro, para qualquer ação que crie ou mova item. `rating_authors_many(ids)` traz quem avaliou vários itens numa chamada (listas de filmes e experiências).

## Funções transversais (09)
- **Linha do tempo** (`/linha-do-tempo`, card na home): `getTimeline(cursor, limit)` em `src/lib/timeline.ts` junta `entries` (com o item) e `trips` com ida até hoje numa rodada; ordem `date`, `created_at`, `id` decrescente; paginação por cursor base64url (`?antes=`), regras puras em `timeline-rules.ts`.
- **Decide por nós**: `DecideButton` nas listas "quero"; sorteio só no cliente (`pickRandom` em `src/lib/decide.ts`), sem consulta nem histórico.
- **Match** (`/match?tipo=`): tabela `swipes` (`item_id`, `author_id`, `choice` like/pass), RLS só para o próprio autor; RPCs `swipe` (grava e diz se deu match), `swipe_queue` (itens "quero" sem minha escolha) e `space_matches` (curtidos pelos dois). A escolha do outro nunca sai do banco.
- **Match para os dois** (14b): `unseen_matches()` / `mark_matches_seen(ids)` sobre `match_seen`; `UnseenMatchesSlot` (Home e Match, num `Suspense` próprio) mostra "Deu match!" de quem não estava no celular, vários numa tela só.
- **Visita do casal** (14c): `src/lib/entries.ts` (`itemEntryRows`, `entryViews`, `getEntry`) lê a visita com `entry_notes` e `entry_photos` embutidos (`ENTRY_COLUMNS` em `entry-columns.ts`). Tela da visita em `/restaurantes/[id]/visitas/[entryId]`, `/filmes/[id]/sessoes/[entryId]` e `/experiencias/[id]/registros/[entryId]` (`EntryScreen`, `entryPath`). Cadastro em `EntryForm` (data, comentário e fotos, redimensionadas no cliente para 1600 px por `resizeImage`) com as ações `addEntry`, `saveEntryNote`, `addEntryPhotos` (uma foto por chamada), `deleteEntryPhoto`, `deleteEntry`.
- `kindPath`/`ItemKind` ficam em `src/lib/kind-path.ts` (sem dependência de servidor) para uso em componentes de cliente; `revalidate.ts` reexporta.
