# AGENTS.md — TwoDo

## Antes de qualquer coisa
No início de **toda** sessão (nova ou fork), leia nesta ordem:
1. `decisions.md` — fonte da verdade sobre o que já foi decidido
2. `briefing.md` — o que é o produto
3. `arquitetura.md` — como ele é construído

Se algo neste chat contradiz o `decisions.md`, o arquivo vence. Pergunte antes de seguir.

## Método de trabalho
- **00-princípios** é a sessão central. Ali se registram ideias, features e bugs, se valida o que foi construído e se planeja cada etapa. Todos os forks saem dela.
- Cada etapa (`01-setup`, `02-auth`, `03-restaurantes`...) é um **fork** do princípios e trabalha numa **branch de mesmo nome**.
- **Planejar** (no princípios): usar a skill `superpowers:writing-plans`. Todo plano termina com uma tarefa final de verificação (lint, typecheck, testes, build), registro no `decisions.md`, commit, push da branch e **abertura do PR com `gh pr create`** (sem crédito a ferramentas). O fork termina mandando ao usuário o link do PR; o merge é do usuário.
- **Executar** (no fork): usar a skill `superpowers:executing-plans` sobre o plano gerado.
- **Ao concluir uma etapa:**
  1. Registrar no `decisions.md` o que foi decidido/mudado.
  2. Commit e **push da branch** para o GitHub, e o fork **abre o PR com `gh pr create`**, na conta do usuário (o `gh` está logado como ele). O usuário revisa e faz o merge na `main`; o fork nunca faz merge.
  3. PRs e commits ficam no nome do usuário: sem coautoria nos commits e sem crédito a ferramentas no PR.
  4. Voltar ao princípios para a próxima etapa.
- Nunca trabalhar direto na `main`.

## Registro de decisões
Toda decisão relevante (stack, modelo de dados, regra de negócio, mudança de escopo, padrão de UI) vai para o `decisions.md` **na mesma sessão** em que foi tomada, no formato definido lá.

## Regras do projeto
- Nenhum arquivo, commit, branch, PR ou comentário do repositório cita assistentes de IA.
- Repositório público: **nunca** usar nomes reais de pessoas em código, seeds, testes, commits ou docs. Usar `user_a`, `user_b`, `member`, `author`.
- Chaves de API só no servidor (`/api/*`, Server Actions). Nunca no cliente.
- Toda tabela de conteúdo tem RLS por `space_id`.
- Toda ação de usuário grava o autor (`created_by` / `author_id`).
- Cor primária vem de `profiles.color` via CSS variables `--primary` / `--primary-strong` (texto colorido) / `--primary-soft` (fundos e badges); conteúdo de outro autor usa `authorColor()`. Não hardcodar cores de usuário; azul/rosa só no logo oficial. Marca em `docs/brand/design-system.md`.
- Preferir componentes shadcn/ui a componentes do zero.
- Responder e documentar em português.

## Comandos
Gerenciador: **npm** (Node 24). Antes de escrever código Next, consultar `node_modules/next/dist/docs/` (Next 16 mudou APIs; ver o fim deste arquivo).

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor local em http://localhost:3000 (service worker desligado) |
| `npm run build` / `npm run start` | build e servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest |
| `npm run test:integration` | testes de RLS e funções contra o Supabase (precisa de `SUPABASE_SERVICE_ROLE_KEY`) |
| `npm run db:new <nome>` | nova migration em `supabase/migrations` |
| `npm run db:push` | aplica migrations no projeto Supabase linkado |
| `npm run db:types` | gera `src/types/database.ts` a partir do banco |

Variáveis da busca de lugares (só servidor): `PLACES_PROVIDER` (`geoapify` padrão ou `google`), `GEOAPIFY_API_KEY`, `PLACES_BIAS` (`"<lon>,<lat>"`, opcional) e `GOOGLE_PLACES_API_KEY` (só com `google`). Ver "Voltar ao Google" no `arquitetura.md`.

Filmes (só servidor): `TMDB_API_KEY` = **API Read Access Token (v4)** do TMDB. Sem ela, busca e recomendação ficam desligadas e o cadastro manual continua funcionando.

Medição de tempo: `PERF_LOG=1` (só servidor) loga `[perf] <etapa> <ms>ms`; desligado por padrão. Ver `docs/performance.md`.

Supabase roda só na nuvem (sem Docker). Uma vez por máquina: `npx supabase login` e `npx supabase link --project-ref <ref>`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
