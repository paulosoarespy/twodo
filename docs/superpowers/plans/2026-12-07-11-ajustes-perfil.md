# 11 — Ajustes, parte 2: perfil que some trava o onboarding

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Continua a branch `11-ajustes`, depois das Tasks 0–6 de `2026-12-07-11-ajustes.md`. A Task 7 (fechamento) daquele plano roda **depois** desta.

**Goal:** quem fica sem linha em `profiles` precisa conseguir passar pelo onboarding, sem ficar voltando para "Quem é você?". Hoje isso acontece com uma conta cujo perfil foi apagado à mão; amanhã pode acontecer por qualquer falha no trigger de cadastro.

**Causa:**
- `profiles` só ganha a linha pelo trigger `on_auth_user_created`, no primeiro login. Apagar o perfil não apaga `auth.users`, então o trigger nunca roda de novo.
- `saveProfile` (`src/actions/profile.ts`) faz `update ... eq("id", userId)`. Sem a linha, o update afeta 0 linhas, não devolve erro e redireciona.
- O guard não encontra perfil e manda de volta ao onboarding. É um ciclo sem mensagem de erro.

**Architecture:**
- **Liberar as contas travadas:** a migration recria o perfil vazio de toda conta sem perfil.
- **Evitar o ciclo:** uma policy de insert do próprio perfil e `saveProfile` com upsert, que confere se a linha foi gravada.

## Global Constraints
- Nunca nomes reais (`user_a`, `user_b`); RLS em `profiles` continua restrita ao próprio id.
- O upsert não pode permitir criar ou editar perfil de outra pessoa.
- `onboarded_at` só é gravado no modo onboarding; no `/perfil` continua sem mexer nele.

## Review Focus
1. Conta com `auth.users`, mas sem `profiles`: o onboarding salva e entra. Teste de integração.
2. `user_a` tentando um upsert com `id` de `user_b`: o RLS recusa. Teste de integração.
3. Salvar que não grava nada mostra "Não foi possível salvar. Tente de novo." e não redireciona. Teste de ação.

---

### Task 8: Perfil recriado e onboarding sem ciclo

**Files:**
- Create: `supabase/migrations/<timestamp>_profile_self_insert.sql` (`npm run db:new profile_self_insert`)
- Modify: `src/actions/profile.ts`
- Test: `tests/integration/profile-recreate.test.ts`, teste de `saveProfile` (criar `src/actions/profile.test.ts` se não existir, no padrão de mock de `src/actions/movies.test.ts`)

**Interfaces:**
- Migration:
  - `insert into public.profiles (id) select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null;`
  - `create policy "criar o próprio perfil" on public.profiles for insert to authenticated with check (id = auth.uid());`
- `saveProfile`:
  - troca `update` por `upsert({ id: userId, ...campos }, { onConflict: "id" })`;
  - chama `.select("id").maybeSingle()`;
  - se vier erro ou nenhuma linha, devolve `{ error: "Não foi possível salvar. Tente de novo." }` sem redirecionar.
- Modo `/perfil`: o upsert não envia `onboarded_at`, então o valor que já existe é mantido.

- [ ] **Step 1: teste de integração** (com os helpers de `tests/integration/helpers.ts`):
  - criar `user_a`; com o service role, apagar a linha de `profiles` de `user_a`;
  - logado como `user_a`, fazer upsert com `{ id, display_name: "user_a", shape, color, onboarded_at }` e conferir que a linha volta;
  - `user_a` fazendo upsert com o `id` de `user_b` → erro de RLS, e o perfil de `user_b` continua igual;
  - rodar a migration de backfill não duplica nada para quem já tem perfil (a chave primária garante).
- [ ] **Step 2: teste de ação:**
  - o mock do upsert devolvendo `data: null` faz `saveProfile` retornar o erro, sem chamar `redirect`;
  - com `data: { id }`, chama `redirect` para o `next`.
- [ ] **Step 3:** rodar os dois → FAIL.
- [ ] **Step 4:** escrever a migration e aplicar com `npm run db:push`. Avisar o usuário assim que estiver aplicada: as contas travadas já entram com isso, mesmo antes do merge.
- [ ] **Step 5:** alterar `saveProfile`.
- [ ] **Step 6:** rodar `npm test` e `npm run test:integration` → PASS.
- [ ] **Step 7: commit** — `git commit -m "fix: onboarding recria perfil que sumiu em vez de voltar ao início"`

Depois: Task 7 do plano principal (fechamento), registrando também esta correção no `decisions.md` e no PR.
