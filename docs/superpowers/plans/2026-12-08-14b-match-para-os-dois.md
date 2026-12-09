# 14b · Match para os dois — Plano de implementação

> **Para quem executa:** use `superpowers:executing-plans` tarefa por tarefa (fork do 00-princípios). Passos com checkbox (`- [ ]`). Pré-requisito: `main` com a 13 mesclada. Independente da 14a e da 14c.

**Objetivo:** corrigir o bug em que "Deu match!" só aparece no celular de quem deu o último toque. Cada pessoa vê a comemoração dos matches que ainda não viu, na próxima vez que abrir o app ou o Match.

**Arquitetura:** tabela `match_seen` (quem já viu qual match). RPC `unseen_matches()` devolve os matches do espaço que `auth.uid()` ainda não viu; `mark_matches_seen(p_item_ids uuid[])` marca. Quem dá o último toque marca na hora (já vê a comemoração). Sem realtime: o aviso chega ao abrir a Home ou o Match.

**Stack:** Supabase (migration, RLS, RPC `security invoker`), Next 16.5, React 19, Vitest.

**Spec:** ideia 4 em `docs/superpowers/plans/2026-12-08-14-ideias.md`.

**Branch:** `14b-match-para-os-dois`.

## Restrições globais
- A escolha do outro continua nunca chegando ao cliente; só o match.
- RLS por `space_id`; cada um só lê e grava o próprio `match_seen`.
- Comemoração usa `MatchCelebration` da 12c (cores dos dois, `CoupleBackdrop`), com movimento reduzido respeitado.
- Migration só com o sim do usuário antes de `npm run db:push`.

## Foco de revisão
1. **Match desfeito** (alguém passa depois) antes de o outro ver: não aparece para ele. Teste de integração.
2. **Vários matches não vistos:** uma comemoração só, com "e mais N" e a lista, não N telas seguidas. Teste de componente.
3. **Quem deu o último toque** não vê a mesma comemoração de novo ao abrir a Home. Teste de integração.
4. **Ex-membro / item apagado:** some de `unseen_matches`. Teste de integração.
5. **Espaço sozinho:** nada aparece, sem erro. Teste de integração.

---

### Tarefa 1: Migration `match_seen` e RPCs
**Arquivos:** Criar `supabase/migrations/<ts>_match_seen.sql`, `tests/integration/match-seen.test.ts`.
- `match_seen(item_id uuid references items on delete cascade, user_id uuid references profiles on delete cascade default auth.uid(), space_id uuid not null, seen_at timestamptz default now(), primary key (item_id, user_id))`. RLS: select/insert só `user_id = auth.uid()` e membro do espaço.
- `unseen_matches() returns setof items`: mesma regra de match de `space_matches` (os dois membros atuais deram `like`, item `want`, do espaço de `auth.uid()`), de todos os kinds, sem linha em `match_seen` para `auth.uid()`; ordem pelo `updated_at` mais recente dos swipes.
- `mark_matches_seen(p_item_ids uuid[]) returns void`: insere `on conflict do nothing`, só itens do espaço de quem chama.
- Backfill: marcar como vistos, para os dois membros, todos os matches existentes (não despejar comemorações antigas).
- `swipe()` passa a inserir em `match_seen` para `auth.uid()` quando devolve `true`.
- [ ] **Passo 1: Testes de integração que falham** (`user_a`, `user_b` com `like` no mesmo item): `user_b` dá o último like → `unseen_matches` de `user_a` tem o item, o de `user_b` não; `user_a` marca → some; `user_a` passa depois do match → some de `unseen_matches` de `user_b`; espaço com um membro → vazio.
- [ ] **Passo 2:** `npm run test:integration -- match-seen`. Esperado: FALHA.
- [ ] **Passo 3:** escrever a migration, pedir o sim, `npm run db:push`, `npm run db:types`.
- [ ] **Passo 4:** `npm run test:integration -- match-seen`. Esperado: PASSA.
- [ ] **Passo 5: Commit.** `feat(match): matches não vistos por pessoa`

### Tarefa 2: Comemoração para quem não estava no celular
**Arquivos:** Modificar `src/lib/match.ts` (`getUnseenMatches`), `src/actions/match.ts` (`markMatchesSeen(ids: string[])`), `src/components/match/match-celebration.tsx`; Criar `src/components/match/unseen-matches.tsx`; Modificar `src/app/(app)/page.tsx` (Home) e `src/app/(app)/match/page.tsx`; Teste `src/components/match/unseen-matches.test.tsx`.
- **Produz:** `UnseenMatches({ items, me, partner })` (cliente): com itens, abre `MatchCelebration` do primeiro; com mais de um, mostra "e mais N matches" e a lista com links (`kindPath`). Ao fechar, chama `markMatchesSeen(ids)` uma vez.
- Home e `/match` buscam `getUnseenMatches()` em paralelo com o resto (`Promise.all`, sem atrasar a primeira pintura: em `Suspense` próprio).
- [ ] **Passo 1: Testes que falham:** 1 item → comemoração com o título; 3 itens → "e mais 2 matches"; fechar chama `markMatchesSeen` uma vez com os 3 ids; 0 itens → nada renderizado.
- [ ] **Passo 2:** `npm test -- unseen-matches`. Esperado: FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(match): comemoração aparece para os dois`

### Tarefa 3: Verificação, registro e PR
- [ ] **Passo 1:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run build`. Esperado: tudo passa.
- [ ] **Passo 2: Com dois celulares:** A curte, B curte → B vê na hora; A abre o app → vê "Deu match!" uma vez; reabrir não repete.
- [ ] **Passo 3:** registrar no `decisions.md`: `match_seen`, `unseen_matches`, backfill, sem realtime (aviso ao abrir).
- [ ] **Passo 4:** commit `docs: decisões da 14b` (sem `Co-Authored-By`) e `git push -u origin 14b-match-para-os-dois`.
- [ ] **Passo 5:** `gh pr create --base main --head 14b-match-para-os-dois --title "14b: match aparece para os dois"`, corpo com resumo, migration aplicada e testes, sem "Generated with Claude Code". Mandar o link. **Não fazer merge.**
