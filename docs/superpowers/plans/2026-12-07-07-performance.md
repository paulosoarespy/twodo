# 07-performance — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o app inteiro abrir e responder rápido: navegação entre telas com resposta visual imediata e conteúdo em menos de 1 s, ações (adicionar, salvar nota, marcar assistido) em menos de 1,5 s, medido em produção.

**Architecture:** medir primeiro, corrigir pelo que a medição mostrar. Hipóteses levantadas no código (a confirmar na Task 1): (1) funções da Vercel na região padrão `iad1` (EUA) com o Supabase em outra região → cada consulta cruza o continente; (2) cada requisição faz `auth.getUser()` no `proxy.ts` **e de novo** em `getSessionState()` — dois round-trips de rede ao Supabase Auth antes de qualquer dado; (3) `getSessionState()` faz `getUser` → (perfil ∥ membership) → `fetchMembers` (2 consultas em série) = 4 round-trips em série, antes das consultas da página; (4) nenhum `loading.tsx`, então o clique não dá retorno até a página inteira chegar; (5) `revalidatePath(..., "layout")` nas ações refaz a frente inteira.

**Tech Stack:** o da `main` atual. Antes de mexer, ler `node_modules/next/dist/docs/` sobre `proxy`, `loading.js`, `cacheComponents`/Suspense, `revalidatePath` e prefetch (`partialPrefetching` já está ligado), e a doc do `@supabase/ssr` sobre `getClaims()` (validação local do JWT, sem ida ao servidor de Auth).

**Spec:** relato do usuário (cliques demorando > 2 s em todo o site; adicionar filme ~5 s observado no teste da 06), `arquitetura.md`, `decisions.md`.

**Pré-requisito:** `main` com o PR #4 (06-filmes). Branch **`07-performance`**, criada a partir da `main` (este plano já está commitado nela).

## Global Constraints
- Commits e PR no nome do usuário: sem `Co-Authored-By: Claude` e sem "Generated with Claude Code". O Claude nunca faz merge.
- Segurança não piora: RLS continua sendo a barreira; toda Server Action e Route Handler continua verificando o usuário. Trocar `getUser()` por `getClaims()` só onde a doc do Supabase garante validação da assinatura do JWT (chaves assimétricas do projeto); se o projeto ainda usa segredo JWT simétrico, `getClaims()` cai em ida ao servidor e não ganha nada — registrar e seguir com as outras correções.
- Nada de cache de dados do espaço entre usuários (`use cache` só para dados públicos como TMDB, já existente).
- Mudança de região da Vercel é configuração do projeto: o executor propõe o valor e o usuário confirma antes de aplicar (`vercel.json` `"regions"` é commitado; deploy é do usuário via merge).
- Toda mudança vem com número antes/depois na tabela de medição (Task 1), em produção ou preview da Vercel, não só em `localhost`.

## Review Focus
1. **Sessão expirada / logout** → depois das mudanças de sessão, usuário deslogado continua indo para `/login` e o token é renovado (proxy ainda grava cookies). (Task 2)
2. **Ação de outro membro** → depois de reduzir `revalidatePath`, o que o outro membro fez continua aparecendo ao recarregar/navegar (não fica cache velho entre usuários). (Task 4)
3. **Rede ruim do celular** → `loading.tsx` aparece imediatamente no clique, sem piscar layout quebrado. (Task 3)
4. **Primeiro acesso / onboarding / convite** → guarda de rota continua redirecionando certo (`routing.test.ts` e `proxy.test.ts` intactos). (Task 2)
5. **Usuário sem espaço** → `getSessionState` otimizado devolve o mesmo formato com `members: []`. (Task 2)

---

### Task 1: Medição (linha de base)

**Files:**
- Create: `src/lib/timing.ts` (+ `timing.test.ts`), `docs/performance.md`
- Modify: `src/lib/profile.ts`, `src/proxy.ts`, páginas `(app)/page.tsx`, `(app)/filmes/page.tsx`, `(app)/filmes/[id]/page.tsx`, `(app)/restaurantes/page.tsx`, `(app)/restaurantes/[id]/page.tsx` (só instrumentação)

**Interfaces:**
- Produces: `timed<T>(label: string, fn: () => Promise<T>): Promise<T>` — mede com `performance.now()` e, quando `process.env.PERF_LOG === "1"`, faz `console.log("[perf] <label> <ms>ms")`; sem a variável, só executa `fn` (custo zero em produção normal). Envolver: `proxy getUser`, `session getUser`, `session profile+membership`, `session members`, e as consultas principais de cada página listada.

- [ ] **Step 1: Teste que falha** — `timing.test.ts`: `timed` devolve o valor de `fn`; com `PERF_LOG=1` chama `console.log` com `/^\[perf\] x \d+(\.\d+)?ms$/`; sem a variável não loga; propaga o erro de `fn`.
- [ ] **Step 2:** `npm test` → FAIL; implementar; `npm test` → PASS.
- [ ] **Step 3:** Instrumentar os pontos acima. Commit `chore: medição de tempo por etapa (PERF_LOG)`.
- [ ] **Step 4:** Descobrir regiões: Supabase (Dashboard → Settings → General → Region, o usuário informa) e função da Vercel (header `x-vercel-id` de uma resposta dinâmica, ex. `/filmes`: o segundo código depois de `::` é a região da função; ou Vercel → Settings → Functions). Anotar em `docs/performance.md`.
- [ ] **Step 5:** Push da branch; o usuário coloca `PERF_LOG=1` no ambiente **Preview** da Vercel. Medir no preview, logado, 5 vezes cada (mediana): home, `/filmes`, `/filmes/[id]`, `/restaurantes`, `/restaurantes/[id]`, e as ações adicionar filme, salvar nota, marcar assistido. Fonte: logs da função na Vercel + tempo total no DevTools (Network, documento/RSC). Tabela "antes" em `docs/performance.md` com: região, round-trips em série por tela, ms por etapa, total.
- [ ] **Step 6:** Commit `docs: linha de base de performance`. **Parar e mostrar a tabela ao usuário** antes da Task 2; se a medição contradizer as hipóteses, ajustar as Tasks 2–5 com ele.

### Task 2: Sessão com menos idas ao Supabase

**Files:**
- Modify: `src/lib/supabase/proxy.ts`, `src/lib/profile.ts`, `src/lib/members.ts` (+ testes existentes `proxy.test.ts`, `routing.test.ts`)
- Create (se preciso): `supabase/migrations/<timestamp>_session_state.sql`, `tests/integration/session-state.test.ts`

**Interfaces:**
- Produces: `getSessionState()` com o mesmo tipo `SessionState`, em no máximo **2 round-trips em série** (auth + uma consulta). Caminho preferido: função SQL `security invoker` `session_state()` que devolve perfil, espaço e membros (id, display_name, shape, color, ordem de entrada) numa chamada `rpc`; RLS continua valendo. Auth: `getClaims()` no lugar de `getUser()` em `getSessionState` e no proxy, se a Task 1 confirmar chaves assimétricas; o proxy continua renovando cookies.

- [ ] **Step 1: Teste que falha** — `session-state.test.ts` (integração, `user_a`/`user_b`): `rpc("session_state")` devolve o próprio perfil, o espaço e os 2 membros em ordem; usuário sem espaço → espaço nulo e membros vazios; não devolve dados de outro espaço.
- [ ] **Step 2:** `npm run test:integration` → FAIL; migration; `db:push`; `db:types`; → PASS.
- [ ] **Step 3:** Reescrever `getSessionState` sobre a função; manter `fetchMembers` para quem usa fora da sessão.
- [ ] **Step 4:** `npm test && npm run test:integration && npm run typecheck` → PASS. Manual: logout, login, onboarding e convite ainda funcionam.
- [ ] **Step 5:** Medir de novo no preview (mesmo método) e anotar "depois da Task 2". Commit `perf: sessão em uma consulta`.

### Task 3: Resposta imediata na navegação

**Files:**
- Create: `src/app/(app)/loading.tsx`, `src/app/(app)/filmes/loading.tsx`, `src/app/(app)/filmes/[id]/loading.tsx`, `src/app/(app)/restaurantes/loading.tsx`, `src/app/(app)/restaurantes/[id]/loading.tsx`, `src/components/ui/skeleton.tsx` (`npx shadcn add skeleton`)

**Interfaces:**
- Produces: esqueletos com o formato da tela (título em Instrument Serif, chips, grade de cards / cabeçalho do item), cores `neutro`; barra de navegação continua visível.

- [ ] **Step 1:** Implementar os `loading.tsx` (componente puro, sem dados).
- [ ] **Step 2:** `npm run build` → PASS. Manual no preview com "Slow 4G" no DevTools: o esqueleto aparece em < 200 ms após o clique em qualquer item da barra e em qualquer card.
- [ ] **Step 3:** Commit `perf: esqueletos de carregamento`.

### Task 4: Páginas e ações sem esperas em série

**Files:**
- Modify: `src/lib/items.ts`, `src/lib/movies.ts`, páginas de `(app)`, `src/actions/*.ts` (o que a Task 1 apontar)

**Interfaces:**
- Produces: em cada página medida, consultas independentes em `Promise.all` (nenhum `await` em série que não dependa do anterior); partes secundárias (recomendação da home, nota/sessões do detalhe) em `<Suspense>` próprio para não segurar o resto; ações revalidam só o necessário (`revalidatePath` da lista e do item, não `"layout"` da frente inteira, quando a medição mostrar custo) e redirecionam sem refazer consultas duplicadas.

- [ ] **Step 1:** Para cada página/ação da tabela, listar no `docs/performance.md` as esperas em série encontradas.
- [ ] **Step 2:** Corrigir uma por uma, rodando `npm test` a cada mudança.
- [ ] **Step 3:** `npm test && npm run test:integration && npm run lint && npm run typecheck && npm run build` → PASS. Manual com as duas contas: ação de um aparece para o outro ao navegar.
- [ ] **Step 4:** Medir de novo e anotar. Commit `perf: consultas em paralelo e revalidação menor`.

### Task 5: Região da Vercel

- [ ] **Step 1:** Se a Task 1 mostrou função e Supabase em regiões diferentes: propor ao usuário `"regions": ["<região da Vercel mais próxima do Supabase>"]` em `vercel.json` (ex.: Supabase `sa-east-1` → Vercel `gru1`), com o ganho esperado pela tabela. Só aplicar com o "sim" dele.
- [ ] **Step 2:** Commit `perf: funções na região do banco`; push; medir no preview e anotar.

### Task 6: Verificação, docs e PR

- [ ] **Step 1:** Tabela final antes/depois em `docs/performance.md`; metas do Goal atingidas ou o motivo de não atingir.
- [ ] **Step 2:** Remover `PERF_LOG` do Preview (o usuário) — o `timed` fica no código, desligado.
- [ ] **Step 3:** Atualizar `arquitetura.md` (sessão em uma consulta, `loading.tsx`, região, `PERF_LOG`) e `CLAUDE.md` (variável `PERF_LOG` na tabela). Registrar no `decisions.md`.
- [ ] **Step 4:** Commit `docs: performance`.
- [ ] **Step 5:** `git push` e `gh pr create --base main --head 07-performance`, título `07-performance: app mais rápido`, com a tabela antes/depois no corpo. Sem atribuição ao Claude. Não fazer merge. Voltar ao 00-princípios.
