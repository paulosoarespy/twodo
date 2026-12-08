# 13 — Perfil e configurações Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** uma aba de configurações onde cada pessoa:
- edita o perfil (nome, cor, forma ou foto);
- vê o próprio e-mail, sai da conta e apaga a conta;
- gerencia o espaço da dupla: sair do espaço ou, se for a dona, remover a outra pessoa.

**Branch:** `13-perfil-configuracoes`, a partir da `main` com a 12a, 12b e 12c.

**Revisão de 2026-12-08 (depois da v2):** visual com o kit `src/components/kit/` (`LargeTitle`, `ListGroup`, `ListRow`, `SheetPage`) e as regras da 12a/12b; convite pela tela `/convidar` da 12c; Task 1 cobre também `trip_items.added_by` e `trip_contributions.author_id`; fotos de visita copiadas para o espaço novo (Task 6).

## Decisões (brainstorm de 2026-12-07)
1. **Onde:** a `/perfil` vira `/configuracoes` (redirect da antiga), aberta pelo símbolo da dupla na home. Seções: Perfil, Conta, Espaço.
2. **Avatar:** a pessoa escolhe entre **forma** (padrão atual) ou **foto**. A foto do Google do login vem como sugestão; dá para trocar por upload.
3. **Quem pode remover:** só quem criou o espaço (`spaces.created_by`, "dona") remove a outra pessoa. A outra só pode **sair**.
4. **Ao sair ou ser removida:**
   - o espaço original mantém tudo, inclusive o que a pessoa criou; o conteúdo dela aparece como **"ex-membro"** (avatar cinza, sem nome);
   - a pessoa que sai ganha um **espaço novo só dela**, com uma **cópia só do que ela criou** (itens, visitas, notas, viagens). O que o outro criou não vai.
5. **Dona sai:** o espaço passa para a outra pessoa, que vira dona e pode convidar alguém.
6. **Apagar conta:** igual a sair, sem a cópia. O conteúdo fica no espaço como "ex-membro". Se era a dona, o espaço passa para o outro; se estava sozinha, o espaço é apagado.

## Architecture
- **Ex-membro** = autor que não está em `space_members` do espaço, ou autor nulo (conta apagada). Calculado na leitura, sem coluna nova. O perfil do ex-membro deixa de ser visível pela RLS de `profiles` (`shares_space_with`), o que já dá o anonimato.
- **Conta apagada:** hoje `created_by`/`author_id` apontam para `profiles` com `on delete cascade`, o que **apagaria o conteúdo**. Migration troca para `on delete set null` e torna as colunas nulas em `items`, `entries`, `ratings`, `trips` e `swipes`. Swipes de ex-membro deixam de contar no match (já filtrado por `space_members`).
- **Sair / remover / transferir:** uma função `security definer` `leave_space(p_user uuid)` faz tudo numa transação: valida permissão (o próprio, ou a dona removendo o outro), copia o conteúdo para o espaço novo, apaga a associação e transfere a posse se preciso.
- **Apagar conta:** Server Action com o client admin (`SUPABASE_SERVICE_ROLE_KEY`, só no servidor): chama a mesma lógica de saída sem cópia (`leave_space(..., p_copy := false)`), apaga a foto do Storage e então `auth.admin.deleteUser`.
- **Foto:** colunas `profiles.avatar_kind` (`'shape' | 'photo'`, padrão `'shape'`) e `profiles.avatar_url`. Upload no bucket `avatars` do Supabase Storage, caminho `<user_id>/avatar.webp`, redimensionado no cliente para 256 px. A sugestão do Google vem de `user_metadata.avatar_url`.

**Tech Stack:** Next.js 16 (App Router, Server Actions), Supabase (RLS, Storage, funções Postgres), shadcn/ui, Vitest, zod.

## Global Constraints
- Nunca nomes reais em código, seeds, testes ou commits (`user_a`, `user_b`).
- Toda tabela de conteúdo tem RLS por `space_id`; toda ação grava o autor.
- Cores de usuário só via `--primary` / `--primary-strong` / `--primary-soft` e `authorColor()`. Ex-membro usa neutro (`--neutro-*`), nunca cor de usuário.
- Chave service role só no servidor.
- Preferir shadcn/ui (`AlertDialog` para ações destrutivas); responder e documentar em português.
- Next 16: consultar `node_modules/next/dist/docs/` antes de API nova.
- Desempenho da 07 não pode regredir: `guard` em paralelo, `getClaims` nas ações, `loading.tsx` na rota nova, sem N+1.
- Ações destrutivas sempre com confirmação; apagar conta pede digitar "apagar".

## Review Focus
1. **Nada some do espaço de quem fica** ao sair, ser removido ou apagar a conta. Teste de integração (Task 3 e 6).
2. **A cópia leva só o que a pessoa criou**, com notas/visitas dela, e nada do outro. Teste de integração (Task 3).
3. **Permissão:** quem não é dona não remove ninguém, nem pela API direta. Teste de integração (Task 3).
4. **Transferência de posse** quando a dona sai ou apaga a conta. Teste de integração (Task 3 e 6).
5. **Ex-membro não vaza nome nem cor** de quem saiu. Teste unitário (Task 4).
6. **Storage:** cada um só escreve na própria pasta de `avatars`. Teste de integração (Task 5).

---

### Task 1: Migration de autoria nula (conta apagada)
**Files:** Create `supabase/migrations/<ts>_author_set_null.sql`
- [ ] Para `items.created_by`, `entries.author_id`, `ratings.author_id`, `trips.created_by`, `trip_items.added_by`, `trip_contributions.author_id`, `swipes.author_id`: `drop not null`, recriar a FK com `on delete set null`.
- [ ] Conferir funções e policies que usam `author_id = auth.uid()` (continuam valendo; nulo nunca é igual).
- [ ] `spaces.created_by`: continua `not null` e com `on delete cascade` em `auth.users`. Por isso a transferência de posse (Task 3) **tem** de rodar antes de `deleteUser`; senão o espaço inteiro do casal é apagado junto. Teste de integração na Task 6.
- [ ] `db:push` (pedir o sim do usuário) e `db:types`.

### Task 2: Migration de avatar e Storage
**Files:** Create `supabase/migrations/<ts>_profile_avatar.sql`
- [ ] `profiles.avatar_kind text not null default 'shape' check (avatar_kind in ('shape','photo'))`, `profiles.avatar_url text`.
- [ ] Bucket `avatars` público para leitura; policies de insert/update/delete só em `name like auth.uid() || '/%'`.
- [ ] Atualizar `session_state()` e `fetchMembers` para trazer `avatar_kind` e `avatar_url`.

### Task 3: Função `leave_space`
**Files:** Create `supabase/migrations/<ts>_leave_space.sql`, `tests/integration/leave-space.test.ts`
- [ ] `leave_space(p_user uuid, p_copy boolean default true) returns uuid` (id do espaço novo, ou nulo), `security definer`, `set search_path = ''`.
- [ ] Permissão: `p_user = auth.uid()` ou `auth.uid()` é `spaces.created_by` do espaço de `p_user`. Senão `raise exception 'forbidden'`. `p_copy = false` só pelo service role.
- [ ] Se `p_copy`: criar espaço novo (`created_by = p_user`); copiar `items` com `created_by = p_user` (novos ids, mapeando antigo → novo), as `entries` e `ratings` de `p_user` desses itens, e `trips` (com `trip_items` só para itens copiados, e os `trip_contributions` de `p_user`) criadas por `p_user`. Swipes não são copiados. `entries.photo_path` copiada é reescrita para a pasta do espaço novo (`<novo_space_id>/<novo_item_id>/<arquivo>`); a função devolve também a lista `(old_path, new_path)` para a Server Action copiar os arquivos (ver Task 6). Assinatura: `returns table (new_space_id uuid, old_path text, new_path text)`.
- [ ] Apagar a linha de `space_members` de `p_user`; inserir `p_user` no espaço novo.
- [ ] Se `p_user` era dona e resta outro membro: `update spaces set created_by = <outro>`. Se não resta ninguém: apagar o espaço.
- [ ] Trocar o `invite_code` do espaço original (o link antigo não deve trazer a pessoa de volta sem novo convite).
- [ ] Testes: `user_a` dona, `user_b` membro, cada um com itens, visitas e notas cruzadas.
  - `user_b` sai: espaço original intacto; espaço novo de `user_b` tem só os itens dele com as notas dele.
  - `user_b` tenta remover `user_a`: `forbidden`.
  - `user_a` remove `user_b`: mesmo resultado da saída.
  - `user_a` sai: `user_b` vira dona.

### Task 4: Ex-membro na leitura
**Files:** Modify `src/lib/members.ts`, `authorColor()`, componentes de avatar de autor (visitas, notas, linha do tempo, match); Create `src/lib/ex-member.test.ts`
- [ ] Helper `authorOf(id, members)` devolve o membro ou `{ kind: "ex" }` (também para `null`).
- [ ] Avatar de ex-membro: forma neutra cinza com a expressão `neutro` (12c), rótulo "ex-membro", sem nome. Momento a dois (`coupleStyle`) nunca usa ex-membro.
- [ ] Testes unitários: autor fora dos membros e autor nulo viram ex-membro; nada da cor antiga.

### Task 5: Foto de perfil
**Files:** Modify `src/components/brand/avatar.tsx`, `src/lib/profile.ts`, `src/components/onboarding/onboarding-form.tsx`; Create `src/components/settings/avatar-picker.tsx`
- [ ] `Avatar` aceita `photo` (imagem redonda) e cai na forma quando `avatar_kind = 'shape'` ou a foto falha.
- [ ] Picker: alternar Forma / Foto. Em Foto, mostra a do Google (se houver) com "Usar esta" e botão "Enviar outra".
- [ ] Upload: redimensiona no cliente (256 px, webp), envia para `avatars/<uid>/avatar.webp`, salva `avatar_url` com versão (`?v=<timestamp>`).
- [ ] Usar a do Google grava `avatar_url` com a URL do Google (sem copiar para o Storage).
- [ ] Teste de integração: `user_b` não escreve na pasta de `user_a`.

### Task 6: Ações de conta e espaço
**Files:** Create `src/actions/settings.ts`, `src/lib/supabase/admin.ts`, `tests/integration/delete-account.test.ts`
- [ ] `leaveSpace()`: chama `leave_space(auth.uid())`; com o client admin, copia cada `old_path` → `new_path` no bucket `photos` (a pessoa já não é membro do espaço antigo, por isso o admin); revalida o layout e redireciona para a home (já no espaço novo). Falha ao copiar uma foto não desfaz a saída: a visita fica sem foto e o erro vai para o log.
- [ ] `removePartner(userId)`: chama `leave_space(userId)` e copia as fotos do mesmo jeito.
- [ ] `signOut()`: reaproveitar `src/actions/auth.ts`.
- [ ] `deleteAccount(confirm)`: valida `confirm === "apagar"`, chama `leave_space(uid, false)` com o admin, apaga `avatars/<uid>/`, `auth.admin.deleteUser(uid)`, encerra a sessão e manda para `/login`.
- [ ] Teste de integração: conta apagada some; itens dela ficam com autor nulo no espaço do outro; dona apagada transfere posse.

### Task 7: Tela `/configuracoes`
**Files:** Create `src/app/(app)/configuracoes/page.tsx`, `loading.tsx`, `src/components/settings/*`; Modify `src/app/(app)/perfil/page.tsx` (vira `redirect("/configuracoes")`), `src/components/home/home-hero.tsx` (link da dupla vai para `/configuracoes`).
- [ ] Layout v2: `LargeTitle` "Ajustes", uma `ListGroup` por seção (Perfil, Conta, Espaço) com `ListRow`; margens e tipografia da 12b; ações destrutivas em `--danger`; nenhum botão afunda.
- [ ] **Perfil:** nome, cor, Forma/Foto (reaproveitar campos do `OnboardingForm` em modo perfil).
- [ ] **Conta:** e-mail (só leitura, das claims), "Sair da conta", "Apagar conta" (AlertDialog com digitar "apagar").
- [ ] **Espaço:** membros com avatar e selo "dona"; `ListRow` "Chamar seu par" levando a `/convidar` quando há vaga; "Sair do espaço" (explica que leva uma cópia do que criou); para a dona, "Remover" no outro membro. Sozinha no espaço: sem "Sair do espaço".
- [ ] Textos de confirmação deixam claro: o que fica, o que vai na cópia, e que não dá para desfazer.
- [ ] Testes de componente: dona vê "Remover"; membro não vê; sozinha não vê "Sair".

### Task 8: Fechamento
- [ ] Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration` e `npm run build`. Esperado: tudo passa.
- [ ] No celular: trocar para foto e voltar para forma; sair do espaço com uma conta de teste e conferir que o outro lado continua com tudo e mostra "ex-membro".
- [ ] Atualizar `briefing.md` (Inter no lugar de Instrument; `/configuracoes` no lugar de `/perfil`; etapas 11, 12 e 13 na ordem de entrega) e `arquitetura.md` (novas colunas, bucket `avatars`, `leave_space`).
- [ ] Registrar no `decisions.md` as decisões acima e as migrations (quais já aplicadas).
- [ ] Commit (sem `Co-Authored-By`) e `git push -u origin 13-perfil-configuracoes`.
- [ ] Abrir o PR com `gh pr create --base main --head 13-perfil-configuracoes --title "13: perfil e configurações"`, corpo com resumo, migrations e resultados dos testes, sem "Generated with Claude Code". Mandar o link ao usuário. **Não fazer merge.**
