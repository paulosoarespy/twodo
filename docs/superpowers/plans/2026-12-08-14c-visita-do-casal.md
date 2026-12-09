# 14c · Visita do casal — Plano de implementação

> **Para quem executa:** use `superpowers:executing-plans` tarefa por tarefa (fork do 00-princípios). Passos com checkbox (`- [ ]`). Pré-requisito: `main` com a 13 mesclada (usa `leave_space` e autor nulo). Rode depois da 14a se as duas estiverem abertas ao mesmo tempo (ambas mexem no detalhe de item).

**Objetivo:** a visita passa a ser do casal. Uma pessoa registra a visita (data); cada um coloca o próprio comentário com várias fotos; tocar na visita abre uma tela com todos os comentários e as fotos daquele dia. O cadastro fica mais curto.

**Arquitetura:**
- `entries` continua sendo a visita (data, quem registrou, `negative`). Saem dela `note`, `dish` e `photo_path`.
- Nova `entry_notes`: um comentário por pessoa por visita (`unique (entry_id, author_id)`), com `note` e `dish`.
- Nova `entry_photos`: várias fotos por visita, cada uma com autor. Até 10 por pessoa por visita.
- Migração dos dados atuais: cada `entries` com `note`/`dish` vira um `entry_notes` do mesmo autor; cada `photo_path` vira um `entry_photos`.
- Vale para os três tipos (restaurante, filme, experiência), porque os componentes de registro são os mesmos; os rótulos continuam por `kindLabels`.

**Stack:** Supabase (migration, RLS, Storage `photos`), Next 16.5 Server Actions, React 19, Vitest.

**Spec:** ideia 1 em `docs/superpowers/plans/2026-12-08-14-ideias.md`.

**Branch:** `14c-visita-do-casal`.

## Restrições globais
- RLS por `space_id` nas duas tabelas novas; cada um só cria, edita e apaga o próprio comentário e as próprias fotos. A visita só é apagada por quem a registrou e só se não tiver comentário nem foto do outro.
- Fotos no bucket `photos`, caminho `<space_id>/<item_id>/<entry_id>/<uuid>.webp`; redimensionar no cliente para no máximo 1600 px, webp, antes de enviar.
- Contagem de visitas (`visit_count`, consistência com 3 visitas, linha do tempo, gatilho `items_done_entry`) continua contando `entries`: nada muda no número.
- Autor de outro membro com `authorColor()`; ex-membro como na 13.
- `leave_space` (13) passa a copiar `entry_notes` e `entry_photos` de quem sai, com os novos caminhos de foto.
- Migration só com o sim do usuário antes de `npm run db:push`.

## Foco de revisão
1. **Dados antigos:** nenhuma nota, prato ou foto some na migração. Teste de integração com uma visita antiga com tudo preenchido.
2. **Segundo comentário da mesma pessoa** na mesma visita edita o primeiro, não duplica. Teste de integração.
3. **Uma foto falha no envio** (de 4): as outras ficam salvas e a tela diz qual falhou. Teste de componente.
4. **Apagar a visita com comentário do outro:** recusado com mensagem. Teste de integração.
5. **Sair do espaço** (13) leva o comentário e as fotos de quem sai, e as fotos abrem no espaço novo. Teste de integração.

---

### Tarefa 1: Migration — comentários e fotos por visita
**Arquivos:** Criar `supabase/migrations/<ts>_entry_notes_photos.sql`, `tests/integration/entry-notes.test.ts`.
- Criar `entry_notes (id uuid pk, entry_id → entries on delete cascade, space_id, author_id → profiles on delete set null default auth.uid(), note text check len ≤ 1000, dish text check len ≤ 120, created_at, updated_at, unique (entry_id, author_id))` e `entry_photos (id uuid pk, entry_id → entries on delete cascade, space_id, author_id → profiles on delete set null default auth.uid(), path text not null unique, created_at)`.
- `space_id` preenchido por gatilho a partir de `entries` (padrão de `swipes_set_space`). RLS: ler = membro do espaço; inserir/editar/apagar = `author_id = auth.uid()` e membro. Gatilho limita 10 fotos por autor por visita (`too_many_photos`).
- Migrar os dados atuais (insert … select de `entries`), depois `drop column note, dish, photo_path` de `entries`.
- `entries` delete: policy passa a exigir `author_id = auth.uid()` e nenhum `entry_notes`/`entry_photos` de outro autor.
- Atualizar `leave_space` para copiar `entry_notes` e `entry_photos` de `p_user` nas visitas copiadas, devolvendo os pares `(old_path, new_path)` das fotos como já faz.
- Atualizar qualquer função/view que leia as colunas removidas (procurar com `grep -rn "photo_path\|\.dish\|\.note" supabase src`).
- [ ] **Passo 1: Testes de integração que falham:** visita antiga com nota, prato e foto → depois da migração tem 1 `entry_notes` e 1 `entry_photos` com os mesmos valores; `user_b` comenta na visita de `user_a`; `user_b` comenta de novo → `upsert` mantém 1 linha; `user_a` não apaga a visita com comentário de `user_b`; 11ª foto do mesmo autor → `too_many_photos`; `leave_space` de `user_b` leva o comentário e as fotos dele.
- [ ] **Passo 2:** `npm run test:integration -- entry-notes leave-space`. Esperado: FALHA.
- [ ] **Passo 3:** escrever a migration, pedir o sim, `npm run db:push`, `npm run db:types`.
- [ ] **Passo 4:** `npm run test:integration`. Esperado: PASSA (inclusive os testes da 13).
- [ ] **Passo 5: Commit.** `feat(visitas): comentários e fotos por pessoa`

### Tarefa 2: Ações de visita, comentário e fotos
**Arquivos:** Modificar `src/actions/entries.ts`, `src/lib/photos.ts`, `src/lib/validation.ts`; Teste `src/actions/entries.test.ts`, `src/lib/photos.test.ts`.
- **Produz:**
  - `addEntry(itemId, date: string, negative: boolean): Promise<{ id?: string; error?: string }>`: cria só a visita e devolve o id.
  - `saveEntryNote(entryId, { note, dish }): Promise<{ error?: string }>`: `upsert` por `(entry_id, author_id)`.
  - `addEntryPhotos(entryId, formData /* photos: File[] */): Promise<{ saved: number; failed: string[]; error?: string }>`: envia uma a uma; cada falha vai para `failed` (nome do arquivo), sem desfazer as outras.
  - `deleteEntryPhoto(photoId)`, `deleteEntry(entryId)` (apaga fotos do Storage; recusa com "Essa visita tem comentário de vocês dois. Apague o seu comentário primeiro." quando o banco recusar).
  - `photoPath(spaceId, itemId, entryId, ext)` com `crypto.randomUUID()`.
- [ ] **Passo 1: Testes que falham:** `addEntryPhotos` com 3 arquivos em que o 2º falha no upload → `{ saved: 2, failed: ["b.jpg"] }`; `saveEntryNote` com nota de 1001 caracteres → erro de validação; `photoPath` termina em `/<entryId>/<uuid>.webp`.
- [ ] **Passo 2:** `npm test -- entries photos`. Esperado: FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(visitas): ações de comentário e várias fotos`

### Tarefa 3: Cadastro de visita mais curto
**Arquivos:** Modificar `src/components/entries/add-entry.tsx`, `entry-form.tsx`; Criar `src/components/entries/photo-picker.tsx`, `src/lib/resize-image.ts`; Teste `src/components/entries/entry-form.test.tsx`, `photo-picker.test.tsx`.
- Fluxo em uma folha (`SheetPage` do kit):
  1. Data (padrão hoje, atalhos "Hoje" e "Ontem") e, em restaurante, "Teve algo ruim?" (`negative`).
  2. "Seu comentário" (prato em restaurante + texto) e fotos — opcionais.
  3. Um botão "Salvar visita": cria a visita, salva o comentário se houver e envia as fotos.
- `PhotoPicker`: `input type="file" accept="image/*" multiple`, miniaturas com "x" para tirar antes de salvar, contador "3 de 10", redimensiona com `resizeImage(file, 1600)` antes de enviar, progresso por foto.
- [ ] **Passo 1: Testes que falham:** "Ontem" preenche a data de ontem (São Paulo); escolher 3 fotos mostra 3 miniaturas e "3 de 10"; tirar uma deixa 2; salvar sem comentário nem foto cria só a visita.
- [ ] **Passo 2:** `npm test -- entry-form photo-picker`. Esperado: FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(visitas): cadastro em uma folha com várias fotos`

### Tarefa 4: Tela da visita
**Arquivos:** Criar `src/app/(app)/restaurantes/[id]/visitas/[entryId]/page.tsx` e `loading.tsx` (e o mesmo em `filmes/[id]/sessoes/[entryId]` e `experiencias/[id]/registros/[entryId]`, reaproveitando um componente), `src/components/entries/entry-detail.tsx`, `src/lib/entries.ts` (`getEntry(entryId)`); Modificar `entry-list.tsx`; Teste `src/components/entries/entry-detail.test.tsx`.
- **Produz:** `getEntry(entryId): Promise<EntryDetail | null>` com visita, comentários (autor, nota, prato) e fotos com URL assinada (1 h), em uma consulta por tabela, em paralelo.
- Lista do item: cada visita vira uma linha (data, avatares de quem comentou, contagem de fotos e a primeira foto em miniatura) que abre a tela da visita.
- Tela da visita: título com a data ("Sábado, 6 de dezembro"), galeria das fotos do dia (grade 3 colunas; toque abre em tela cheia com deslizar entre fotos), um bloco por pessoa com avatar, nome (ou "ex-membro"), prato e comentário. Se o seu comentário não existe: "Adicionar seu comentário" (abre o passo 2 da Tarefa 3). Se existe: "Editar". Suas fotos com opção de apagar.
- [ ] **Passo 1: Testes que falham:** visita com comentários de `user_a` e `user_b` mostra os dois blocos na ordem de criação; visita sem o seu comentário mostra "Adicionar seu comentário"; 5 fotos → 5 miniaturas; autor nulo mostra "ex-membro".
- [ ] **Passo 2:** `npm test -- entry-detail`. Esperado: FALHA.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test`, `npm run typecheck`, `npm run lint`. Esperado: passa.
- [ ] **Passo 5: Commit.** `feat(visitas): tela da visita com os comentários e fotos do dia`

### Tarefa 5: Verificação, registro e PR
- [ ] **Passo 1:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run build`. Esperado: tudo passa.
- [ ] **Passo 2: Com as duas contas no celular:** A registra a visita com 3 fotos; B abre a visita e comenta com 2 fotos; os dois veem a tela da visita com os dois comentários e as 5 fotos; visitas antigas continuam com nota e foto.
- [ ] **Passo 3:** atualizar `arquitetura.md` (tabelas `entry_notes`/`entry_photos`, colunas removidas de `entries`) e registrar no `decisions.md`.
- [ ] **Passo 4:** commit `docs: decisões da 14c` (sem `Co-Authored-By`) e `git push -u origin 14c-visita-do-casal`.
- [ ] **Passo 5:** `gh pr create --base main --head 14c-visita-do-casal --title "14c: visita do casal"`, corpo com resumo, migration aplicada e testes, sem "Generated with Claude Code". Mandar o link. **Não fazer merge.**
