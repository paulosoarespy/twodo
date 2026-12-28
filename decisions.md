# Decisões — TwoDo

Log de decisões do projeto. Mais recente no topo. Toda sessão lê este arquivo no início e registra aqui o que decidir.

**Formato:**
```
## AAAA-MM-DD — Título curto
**Etapa:** 00-princípios | 01-setup | ...
**Decisão:** o que foi decidido
**Por quê:** motivo
**Alternativas consideradas:** (opcional)
```

---

## 2026-12-28 — 15 animações a dois implementada
**Etapa:** 15-animacoes-a-dois
**Decisão:** movimento só nos momentos a dois e na troca de card do match, animando apenas `transform` e `opacity`, sem biblioteca nova.
- **Baralho do match:** o card de trás já mostra o próximo item e vai de `scale(0.95)` a `scale(1)` enquanto o da frente sai (300 ms, `cubic-bezier(0.32, 0.72, 0, 1)`). Os cards têm `key` por item: antes, o próximo voltava deslizando pela lateral.
- **"Deu match!" e "Agora é a dois":**
  - fundo em fade de 200 ms;
  - cada personagem vem 24 px do seu lado, com mola de 500 ms e bounce 0.2 em `linear()` (sem suporte, `cubic-bezier(0.23, 1, 0.32, 1)`);
  - título, texto e pôster sobem 8 px em 300 ms, com atraso de 80 ms.
- `PairMark` só anima com `entrance`; na Home e nos cards continua parado.
- **Movimento reduzido:** só fades de 200 ms.
- **Correção:** erro ao gravar o voto antes do fim da saída fazia o baralho pular o card; agora ele volta.
**Por quê:** o app precisa de pouco movimento, concentrado nos momentos do casal.
**Alternativas consideradas:** animar barra inferior, abas, coração de favorito e pódio; descartado por serem de uso frequente ou informação para ler.

## 2026-12-28 — Repositório sem citação a assistentes de IA
**Etapa:** 00-princípios
**Decisão:** nenhum arquivo, commit, branch, PR ou comentário cita assistentes de IA. As instruções do projeto ficam só no `AGENTS.md`, e arquivos de configuração local de ferramentas ficam fora do git.
**Por quê:** pedido do usuário em 2026-12-28.

## 2026-12-26 — Aviso de versão nova com botão "Atualizar"
**Etapa:** aviso-atualizacao
**Decisão:** o app aberto compara a própria versão com a publicada e avisa na Home (no topo, abaixo de "Para vocês") e em Ajustes (seção "Aplicativo"). Tocar em "Atualizar" recarrega a página, que já vem da rede na versão nova.
- Versão = `VERCEL_DEPLOYMENT_ID` (ou o SHA do commit), gravada no build como `APP_VERSION` e servida em `/api/version`. Depende de "Enable access to System Environment Variables" ligado na Vercel. Sem versão (dev), o aviso fica desligado.
- A consulta acontece ao abrir e ao voltar para o app, no máximo uma por minuto. Sem rede, não avisa.
- `/api/version` nunca vem do cache do service worker e não passa pelo proxy de sessão.
- Sem aviso pendente, Ajustes mostra "Versão: Atualizada".
**Por quê:** o iPhone retoma o app instalado da memória, sem recarregar, e a pessoa precisava reinstalar para ver a versão nova.
**Alternativas consideradas:** service worker em espera (`skipWaiting: false`) com aviso (descartada: as páginas já vêm da rede, então o que falta é só recarregar); recarregar sozinho (descartada: perderia um formulário no meio).

## 2026-12-26 — Filmes avaliados por critérios
**Etapa:** 15-criterios-filmes (branch `p/project-thread-queune`)
**Decisão:** a nota de cada pessoa no filme passa a ser a média de fotografia, música, suspense, atores e plot twist, de 1 a 5 cada.
- Suspense e plot twist têm o botão "Não se aplica": o critério não é gravado e fica fora da média. Os outros três são obrigatórios.
- O formulário mostra a média enquanto a pessoa responde; a nota do casal mostra os critérios de cada um.
- Notas antigas (`{nota}`) continuam valendo até a pessoa reavaliar o filme.
- Restaurante e experiência não mudam.
- Migration `20261226120000_movie_criteria.sql`: aplicar **antes** do merge. Ela aceita os dois formatos, então o app em produção segue funcionando.
**Por quê:** pedido do usuário em 2026-12-26: uma nota só não diz do que cada um gostou.
**Alternativas consideradas:** converter as notas antigas em critérios (descartada: inventaria notas que ninguém deu).

## 2026-12-09 — 14c visita do casal implementada
**Etapa:** 14c-visita-do-casal
**Decisão:** a visita passa a ser do casal, nos três tipos (restaurante, filme, experiência).
- `entries` continua sendo a visita (data, quem registrou, ponto negativo). Cada pessoa põe o próprio comentário (`entry_notes`: um por pessoa por visita, prato e texto) e as próprias fotos (`entry_photos`: até 10 por pessoa por visita).
- Notas, pratos e fotos antigos foram copiados para as tabelas novas, como comentário e foto de quem registrou.
- **As colunas antigas `entries.note`, `dish` e `photo_path` ainda existem.** O app em produção ainda as usava na hora do `db:push`; o gatilho `entries_legacy_sync` copia o que for gravado nelas. **Pendente depois do merge da 14c:** uma migration que apaga as colunas, o gatilho e o teste `tests/integration/entry-legacy.test.ts`.
- A visita só é apagada por quem registrou, e só sem comentário nem foto do outro membro atual. Recusa: "Essa visita tem comentário ou foto da outra pessoa. Ela precisa apagar o que colocou antes." Conteúdo de quem já saiu do espaço não segura a visita.
- Cadastro numa folha só, no detalhe do item: data (com "Hoje" e "Ontem"), "Teve algo ruim?" em restaurante, seu comentário e fotos. Um botão "Salvar visita" faz tudo. As fotos são redimensionadas no cliente para 1600 px (WebP; JPEG no Safari) e enviadas uma por vez. A que falha fica marcada e "Tentar de novo" reenvia só ela, sem criar outra visita.
- Tela da visita (`/restaurantes/[id]/visitas/[entryId]`, `/filmes/[id]/sessoes/[entryId]`, `/experiencias/[id]/registros/[entryId]`):
  - data por extenso;
  - galeria em 3 colunas, com tela cheia e deslizar entre fotos;
  - um bloco por pessoa;
  - "Adicionar seu comentário" ou "Editar";
  - apagar as próprias fotos;
  - "Apagar visita" para quem registrou.
- A linha na lista do item abre a tela da visita e mostra a data, os avatares de quem comentou, o número de fotos, a primeira foto e uma prévia do comentário de quem registrou.
- `leave_space` passou a levar as visitas dos itens copiados em que a pessoa registrou, comentou ou pôs foto, com o comentário e as fotos dela nos caminhos novos.
- Migration `20261209030000_entry_notes_photos.sql`, já aplicada em produção.
**Por quê:** ideia 1 do usuário em 2026-12-08: a visita era de uma pessoa só e o cadastro era longo.
**Alternativas consideradas:**
- apagar as colunas antigas na mesma migration (descartada: quebraria a linha do tempo e o registro em produção até o merge);
- rota própria com `SheetPage` para o cadastro (adiada: o formulário numa folha só, no detalhe, já cobre o fluxo).

## 2026-12-09 — 14b match para os dois implementada
**Etapa:** 14b-match-para-os-dois
**Decisão:** corrigido o "Deu match!" que só aparecia no celular de quem deu o último like.
- Tabela `match_seen` (item, pessoa, espaço): quem já viu qual match. RLS: cada um só lê e grava o próprio.
- `unseen_matches()` devolve os matches do espaço (todos os tipos, mesma regra de `space_matches`) que a pessoa ainda não viu, mais recente primeiro. `mark_matches_seen(ids)` marca e ignora itens de fora do espaço.
- `swipe()` marca como visto para quem deu o último like, que já vê a comemoração na hora.
- Os matches que já existiam ficaram marcados como vistos pelos dois (backfill), para não aparecer tudo de uma vez.
- Sem realtime: o aviso chega ao abrir a Home ou o Match (`UnseenMatchesSlot` num `Suspense` próprio). Vários matches de uma vez: uma tela só, com "e mais N matches". Fechar ou abrir um item marca todos como vistos; sem rede, a comemoração volta na próxima abertura.
- Quando alguém sai do espaço, os matches dali se desfazem e o "já vi" do espaço é apagado (gatilho em `space_members`), para quem fica receber a comemoração com a próxima pessoa.
- Migrations `20261209000000_match_seen.sql` e `20261209020000_match_seen_reset.sql`, já aplicadas em produção.
**Por quê:** ideia 4 do usuário em 2026-12-08: a outra pessoa nunca ficava sabendo do match.
**Alternativas consideradas:** realtime do Supabase (adiado: o aviso ao abrir resolve o caso e não mantém conexão aberta no PWA).

## 2026-12-09 — 14a rapidez, busca e filmes implementada
**Etapa:** 14a-rapidez-filmes
**Decisão:**
- **Lentidão:** sem medição logada em produção nesta etapa (o fork rodou de noite, sem a conta do usuário). Correções pela leitura do código, registradas em `docs/performance.md`:
  - pôsteres do TMDB pedidos direto no tamanho certo (`remoteImageProps` em `src/lib/tmdb-image.ts`: 2x a largura em CSS, teto `w780`, `unoptimized`), sem passar pelo otimizador da Vercel;
  - `loading.tsx` em toda tela de `(app)`, com o teste `loading-coverage.test.ts` para não voltar a faltar;
  - a Home não faz mais a contagem de filmes à parte.
- **Busca com "x":** `SearchField` do kit (pílula de vidro, lupa e "x" que limpa sem tirar o foco). Usado nas listas e nas buscas de filme e de restaurante.
- **Adicionar filme sem sair da busca:** `quickAddMovie` grava sem redirecionar e devolve o id; filme já no espaço devolve o id existente. Na busca:
  - "Quero ver" e "Já vimos" viram um check ("Na lista" / "Já vimos");
  - tocar no corpo de um filme fora da lista adiciona em "Quero ver" e abre a tela dele;
  - filme que já está no espaço aparece com o check e o link.
- **Busca com conteúdo antes de digitar:** `/filmes/novo` mostra "Em alta" (`cachedTrending`, que segue com cache de dias), entregue como promessa: o campo aparece na hora e "Em alta" chega quando o TMDB responder. A busca roda sozinha 300 ms depois de parar de digitar (2+ letras); o botão "Buscar" saiu e o Enter ainda busca. Resposta antiga que chega depois de uma busca nova é descartada.
- **Filmes em lista vertical:** `?ver=lista` em `/filmes` mostra a aba inteira um embaixo do outro (`PosterRow` dentro de `ListGroup`); o botão ao lado das abas alterna. Os títulos das prateleiras abrem a aba já em lista. Restaurantes e Experiências continuam como estão.
- **Restaurantes perto de vocês:** ao focar a busca de restaurante, o app pede a localização uma vez por aba e guarda o ponto arredondado a 2 casas (~1 km) no `sessionStorage`. O ponto só vai no `fetch` para `/api/places/search` (`near=lon,lat`), que ignora valor inválido. Geoapify usa o ponto no `bias`; Google, um `locationBias` de 30 km. Sem ponto (negou ou falhou), vale o `PLACES_BIAS`. **Configurar na Vercel:** `PLACES_BIAS=-47.9319,-19.7483` (Uberaba).
**Por quê:** ideias 2, 3, 5, 6, 7 e 8 do usuário em 2026-12-08 (`docs/superpowers/plans/2026-12-08-14-ideias.md`).

## 2026-12-08 — 13 perfil e configurações implementada
**Etapa:** 13-perfil-configuracoes
**Decisão:**
- **Ajustes em `/configuracoes`** (a `/perfil` redireciona), aberta pela dupla na Home. Seções Perfil, Conta e Espaço com `LargeTitle`, `ListGroup` e `ListRow` da 12b.
- **Avatar:** forma (padrão) ou foto. `profiles.avatar_kind` e `avatar_url`; foto do Google sugerida ou enviada (256 px, webp) para o bucket público `avatars/<user_id>/avatar.webp`, em que cada um só escreve na própria pasta. `saveAvatar` só aceita a própria pasta do bucket ou `lhN.googleusercontent.com`, em https. A foto aparece nos Ajustes; as listas seguem com a forma.
- **Conta apagada não apaga conteúdo:** `created_by`/`author_id` de itens, registros, notas, viagens, itens de viagem e aportes passam a `on delete set null`. Swipes seguem em cascata (a chave primária inclui o autor). A nota não é revalidada no update que só zera o autor.
- **Ex-membro:** autor nulo ou fora do espaço vira "Ex-membro" cinza (`authorOf`, `memberColor`, `EX_MEMBER` em `lib/members.ts`), nunca com a cor de quem está olhando.
- **`leave_space(p_user, p_copy)`** numa transação: só a própria pessoa sai; só a dona (`spaces.created_by`) remove o par; sem cópia, só pelo service role (apagar conta). Quem sai leva cópia do que criou (itens, os próprios registros e notas, viagens com os itens copiados e os próprios aportes) para um espaço novo; o espaço original fica com tudo, troca o código de convite e, se a dona sai, passa para o outro. Sozinho não sai; ao apagar a conta sozinho, o espaço é apagado. Swipes de quem sai são apagados. Durante a cópia, os gatilhos `items_done_entry`, `entries_mark_done` e `ratings_validate` pulam (flag `twodo.copying` da transação). Fotos de visita são copiadas pela Server Action com o client admin; falha numa foto não desfaz a saída.
- **Apagar conta:** digitar "apagar"; `leave_space` sem cópia antes do `deleteUser` (senão `spaces.created_by` apagaria o espaço do casal em cascata), remove a foto e encerra a sessão. Precisa de `SUPABASE_SERVICE_ROLE_KEY` no ambiente do servidor (Vercel).
- Migrations `20261208100000_author_set_null.sql`, `20261208101000_profile_avatar.sql` e `20261208102000_leave_space.sql`, já aplicadas em produção.
**Por quê:** cada pessoa precisa controlar perfil, conta e espaço sem que a saída de um apague a história do outro.
**Pendências menores:** foto ainda não aparece nas visitas, linha do tempo e notas; a nota de ex-membro segue a regra às cegas (aparece depois de você avaliar).

## 2026-12-08 — 12c fluxos v2 implementada
**Etapa:** 12c-fluxos-v2
**Decisão:** fluxos v2 do Figma no código:
- **Momento a dois** ("Deu match!" e "Agora é a dois") mistura as cores dos dois perfis, nunca azul e rosa fixos.
  - `coupleStyle(a, b)` gera `--a-100/500` e `--b-100/500`.
  - `CoupleBackdrop`: a cor 100 de A vem de cima (até 78%) e a de B de baixo, sobre `--bg-page`.
  - Confete com 34 peças em posições fixas: metade na cor de A, metade na de B e o brilho em amarelo `#F5B400`.
  - Par com a mesma cor fica monocromático e os dois se distinguem pela forma.
- **Expressões do personagem:** neutro, feliz, calmo e surpreso (`EXPRESSIONS`, tiradas do Figma 55:110). `Avatar`, `ShapePaths` e `PairMark` recebem `expression`, com `neutro` como padrão.
- **Gesto do match** com Pointer Events, sem biblioteca nova:
  - o card inclina até 12°;
  - o selo "QUERO" ou "PASSO" aparece a partir de 40 px;
  - decide com mais de 100 px ou mais de 0,11 px/ms;
  - arraste mais vertical que horizontal é rolagem e não decide (`touch-action: pan-y`);
  - saída de 300 ms com `cubic-bezier(0.32, 0.72, 0, 1)`;
  - uma decisão por card: um segundo soltar ou um toque no meio da saída é ignorado;
  - com movimento reduzido, sem inclinação e com fade de 200 ms.
  - "Deu match!" virou tela cheia com as cores da dupla, no lugar do diálogo.
- **`/convidar`:** cena da porta (Figma 79:778, personagem em `currentColor`).
  - Primeiro "Chame seu par", com "Enviar link" (compartilhar nativo; sem ele, copia) e "Copiar código".
  - Depois "Agora é com seu par", com o código agrupado "K7P · M2Q".
  - Criar o espaço leva para `/convidar`.
  - Na Home, o card "Chamar seu par" substitui o card antigo de convite.
- **Comemoração "Agora é a dois"** aparece uma vez por aparelho e por espaço, com a chave `twodo:par-celebrado:<spaceId>` no `localStorage`.
- **Copy sem o nome do par antes de ele entrar:** "Agora é com seu par" e "Esperando seu par entrar…".
- **Onboarding v2:**
  - entrada com os 6 personagens em 6 cores e botão do Google escuro (`--action-neutral`);
  - perfil com indicador de passos e seletor de cor sem borda preta (anel branco interno e halo na cor);
  - espaço com a cena da porta e duas opções;
  - passo do código numa pílula grande; o cliente normaliza o código (`normalizeInviteCode`: só letras e números, em maiúsculas);
  - convite recebido na cor de quem convidou.
**Por quê:** fechar a etapa 12 com os fluxos aprovados no Figma.
**Alternativas consideradas:** biblioteca de gestos (descartada: o gesto cabe em um hook); guardar a comemoração no banco (adiada, porque `localStorage` basta e não exige migration).

## 2026-12-08 — 12a fundação v2 implementada
**Etapa:** 12a-fundacao-v2
**Decisão:** fundação v2 do Figma aplicada ao código, sem redesenhar as telas (as telas ficam para a 12b e os fluxos para a 12c). Decisões da sessão de design de 2026-12-08:
- **Fonte:** Inter variável, com eixo `opsz`, no lugar de Instrument Sans e Serif. Títulos sem itálico, com a escala `text-*` do `tokens.css`.
- **Tokens v2:** fundo creme `#F7F5F2`, afundado, card branco, texto secundário, perigo `#D62933`, vidro e cores por categoria (filmes, restaurantes, experiências, viagens). Os semânticos do shadcn apontam para eles. `userThemeStyle` injeta a escala `--user-50…900` inteira.
- **Botão principal:** usa a cor 500 do usuário com texto **sempre branco**, nas 8 cores, mesmo abaixo de 4.5:1. Decisão do usuário, não reabrir.
- **Sem botão que afunda:** nada de `translate-y` nem `scale` no `:active`; o toque responde com opacidade 0.8 em 100 ms.
- **Barra de baixo:** flutuante, de vidro, com 4 itens só com ícone e `aria-label` (Início, Filmes, Restaurantes, Experiências). Viagens entra pela Home e `/viagens*` acende Início. Por enquanto há um link provisório na Home; a 12b troca pelos atalhos.
- **16 px mínimo:** a exceção é só para título (15 px) e sublegenda (12 px) de card.
- **Momentos a dois** (match e similares) misturam as cores dos dois perfis. Vale a partir da 12c.
- **Mobile nativo incorporado à 12a:**
  - viewport com `viewport-fit=cover` e `interactive-widget=resizes-content`;
  - `theme-color #F7F5F2`;
  - sem destaque de toque nem atraso (`touch-action: manipulation`);
  - `overscroll-behavior: none` na raiz;
  - `user-select: none` só em controles;
  - zoom nunca é bloqueado.
**Por quê:** a direção v2 do Figma pede uma base mais limpa e legível, que se pareça com um app instalado no celular.
**Alternativas consideradas:** manter Instrument Serif nos títulos; escurecer o botão nas cores claras para passar no AA (recusado pelo usuário).

## 2026-12-07 — 11-ajustes implementada
**Etapa:** 11-ajustes
**Decisão:** pendências menores das revisões da 08b, 09 e 10 resolvidas:
- formulários de viagem e de aporte mostram todos os erros de uma vez, cada um embaixo do seu campo (`fieldErrors`, `aria-describedby`); `tripSchema` e `contributionSchema` passaram a checar tudo num `superRefine` só;
- `deleteTrip`, `unlinkItem`, `deleteItem` e `deleteContribution` tratam 0 linhas apagadas (RLS) como erro, e a tela mostra a mensagem; apagar restaurante ou experiência revalida `/viagens`;
- o sorteio limpa o intervalo ao fechar o diálogo;
- a linha do tempo compara strings em ordem de bytes, igual ao Postgres;
- geocode do destino guardado por 1 h na instância (restaurantes e hotéis dividem a mesma busca); "Escolhida" compara pelo link do hotel (`lodging_url`); aporte de ex-membro vira segmento "Ex-membro" na barra; o diálogo de adicionar à viagem tem descrição;
- migration `20261208000000_ajustes_11.sql`: índice parcial em `swipes` e erro único `item_not_in_space` no vínculo de viagem (quem é de fora não descobre se a viagem existe).
**Correção do perfil que some (11, parte 2):** apagar a linha de `profiles` deixava a conta num ciclo no onboarding (o `update` afetava 0 linhas, sem erro). Migration `20261208010000_profile_self_insert.sql` recria o perfil vazio de quem está sem e cria a policy "criar o próprio perfil" (insert só com `id = auth.uid()`); `saveProfile` usa upsert e mostra "Não foi possível salvar. Tente de novo." quando nada é gravado. As duas migrations já estão aplicadas em produção.
**Pendências menores (revisão final):** o índice `swipes_space_like` começa por `space_id` e as consultas de match filtram por `item_id` (a chave primária já atende; o índice provavelmente não é usado); geocode sem resultado também fica 1 h em cache; os avisos de erro ao apagar só somem ao tentar de novo.
**Por quê:** fechar as pendências antes das próximas etapas; a conta do usuário estava travada em produção.

## 2026-12-07 — Plano da 11-ajustes
**Etapa:** 00-princípios
**Decisão:** a 11 junta as pendências menores das revisões da 08b, 09 e 10: formulários de viagem e aporte com todos os erros por campo; deletes que não apagam nada passam a avisar e apagar item revalida `/viagens`; sorteio para a animação ao fechar; ordem da linha do tempo por comparação crua de string (igual ao banco); geocode em cache, hospedagem "Escolhida" pelo link, aporte de ex-membro como segmento "Ex-membro", descrição no diálogo de adicionar; índice parcial em `swipes` e erro único no vínculo de viagem. Plano em `docs/superpowers/plans/2026-12-07-11-ajustes.md`. A validação em produção da 10 (PR #9) fica para quando a conta nova estiver no espaço: o usuário apagou o próprio perfil para testar com outra conta.
**Por quê:** fechar as pendências antes de novas edições do usuário.

## 2026-12-07 — 10-viagens-extras implementada
**Etapa:** 10-viagens-extras
**Decisão:** título do mês da linha do tempo com só a primeira letra maiúscula ("Dezembro de 2026"). Sugestões no destino: `nearby` no provedor de lugares (Geoapify: geocode sem filtro de país + raio de 5 km; Google: text search), até 8 por categoria, cache de 1 hora em `cachedSearchNearby`; seção "Sugestões no destino" na viagem, em `Suspense` próprio, escondida sem chave. Restaurante sugerido vira item "quero ir" ligado à viagem (se já existe, só liga). Hotel vira a hospedagem da viagem (`trips.lodging_name`, `lodging_url`), com o link validado no servidor (só Google Maps em https). Meta de economia: `trips.savings_goal_cents` (> 0, vazio remove) e `trip_contributions` (valor > 0, data até hoje, nota até 200; só o autor apaga); card com "Guardado R$ X de R$ Y", percentual até 100, selo "Meta atingida!" e barra empilhada por membro em `authorColor()` (acima da meta os segmentos dividem o total). Migrations `20261207230000_trip_lodging.sql` e `20261207231000_trip_savings.sql`, aplicadas.
**Por quê:** fecha o que o briefing pedia para viagens.
**Pendências menores (revisão):** o formulário de viagem mostra um erro por vez e "Valor inválido." não diz o campo; erro ao apagar aporte não aparece; Geoapify geocodifica o destino duas vezes por viagem (cota, não tempo); "Escolhida" compara pelo nome do hotel; aporte de ex-membro conta no total sem segmento na barra.

## 2026-12-07 — 09 validada e plano da 10-viagens-extras
**Etapa:** 00-princípios
**Decisão:** 09 (PR #8) testada em produção: linha do tempo (ordem, viagem futura fora, card na home), decide por nós (1 item sem "Sortear outro", 0 itens sem botão) e match (fila, fim da fila) ok; o match com as duas contas fica para o teste manual. Achado: título do mês "Dezembro De 2026" (classe `capitalize`); vira Task 0 da 10. A 10 fecha o que falta das viagens no briefing: sugestões de restaurantes e hotéis no destino (`nearby` no provedor de lugares: geocode + raio de 5 km no Geoapify, text search no Google; restaurante vira item "quero ir" ligado à viagem; hotel vira a hospedagem escolhida em `trips.lodging_name/lodging_url`) e meta de economia (`trips.savings_goal_cents`, tabela `trip_contributions` com aportes por membro, só o autor apaga; barra empilhada com `authorColor()`). Plano em `docs/superpowers/plans/2026-12-07-10-viagens-extras.md`.
**Por quê:** são os últimos itens do briefing; hotel não tem registro nem nota, então não vira item.
## 2026-12-07 — 09-transversais implementada
**Etapa:** 09-transversais
**Decisão:** linha do tempo em `/linha-do-tempo` (registros de todas as frentes + viagens com ida até hoje, pela data de ida, agrupados por mês, "Mais antigos" com cursor `(date, created_at, id)`) e card com os 3 eventos mais recentes na home. "Decide por nós" nas listas "quero" de filmes, restaurantes (respeita a tag) e experiências, sorteio só no cliente, sem histórico, sem repetir o anterior. Modo match em `/match` com abas por tipo: tabela `swipes` (migration `20261207220000_swipes.sql`, aplicada) e RPCs `swipe`, `swipe_queue`, `space_matches`; a escolha do outro nunca chega ao cliente, só o match; "passar" desfaz o match; item feito ou apagado sai. Entradas: botão "Modo match" na home (só com dupla) e links "Match" nas listas; barra de baixo segue com 5 itens. `kindPath` foi para `src/lib/kind-path.ts` para poder ser usado em componentes de cliente. Pendências menores da revisão: ordenação em JS da linha do tempo usa `localeCompare` (pode divergir do banco em empate raríssimo no mesmo segundo), sorteio não para a animação ao fechar o diálogo, `space_matches` sem índice próprio (ok na escala de um casal).
**Por quê:** funções transversais do briefing; o match segue a regra da nota às cegas.
## 2026-12-07 — 08b validada e plano da 09-transversais
**Etapa:** 00-princípios
**Decisão:** 08b (PR #7) testada em produção: registro automático ao criar como feito, criar/editar/apagar viagem, fases, custo, vincular e tirar itens, "Na viagem" e 5 itens na barra ok. Ponto menor: o formulário de viagem mostra um erro por vez. Plano da 09 em `docs/superpowers/plans/2026-12-07-09-transversais.md`: linha do tempo (registros + viagens com ida até hoje, paginação por cursor `(date, created_at, id)`, card na home); "decide por nós" só no cliente sobre a lista "quero" já carregada, sem repetir o anterior; modo match com tabela `swipes` e RPCs `swipe`, `swipe_queue`, `space_matches`, em que a escolha do outro nunca chega ao cliente e "passar" desfaz o match. Barra de baixo fica com 5 itens; as novas telas entram pela home e pelas listas. Fora da 09 e ainda pendentes do briefing: sugestões de restaurantes e hotéis no destino e meta de economia da viagem.
**Por quê:** as três funções são as transversais do briefing; o match às cegas segue a regra da nota às cegas.
## 2026-12-07 — 08b-viagens implementada
**Etapa:** 08b-viagens
**Decisão:**
- **Correção da 08a:** item criado ou movido para feito sem registro ganha um registro de hoje (trigger `items_done_entry`, migration `20261207200000_done_entry.sql`, aplicada). O backfill usou a data de criação do item como aproximação. As listas usam `rating_authors_many` (sem N+1). `RatingForm`, `RateButton` e `DeleteEntryButton` passam a exigir `kind`.
- **Viagens** em tabelas próprias `trips` / `trip_items` (migration `20261207210000_trips.sql`, aplicada), fora de `items`. Vínculo só com restaurante e experiência do mesmo espaço, checado no banco. Fase calculada pelas datas no fuso de São Paulo. Custo de hospedagem em centavos BRL, aceitando "1.234,56", "1234,5", "1234" e "R$ 80". Rotas `/viagens`, `/viagens/nova`, `/viagens/[id]`, `/viagens/[id]/editar`. "Na viagem" nas páginas de restaurante e experiência. Navegação com 5 itens (texto 11 px). Componente `dialog` do shadcn adicionado.
**Por quê:** plano 08b; viagem não tem registro nem nota, o estado vem das datas.
**Pendências (revisão final, menores):** o trigger de vínculo devolve erros diferentes que deixam alguém de fora, com os dois ids, saber se a viagem existe; `deleteTrip`/`unlinkItem` não avisam quando o RLS filtra a linha; apagar um item não revalida `/viagens`; o diálogo de adicionar não tem descrição para leitor de tela; listas dependem só do RLS (igual às outras frentes).

## 2026-12-07 — 08a validada; correções entram na 08b
**Etapa:** 00-princípios
**Decisão:** 08a (PR #6) testada em produção: criar, marcar como feito, nota, favorito, lista "Feito" e rótulos ok. Achado: criar já como feito grava `done` sem registro. Correção vai como Task 0 da 08b, no banco: trigger `items_done_entry` cria um registro de hoje (São Paulo) quando o item vira `done` sem nenhum registro, com backfill dos itens atuais; vale para todas as ações de criar e para `setStatus`. Junto: `rating_authors_many` para tirar o N+1 das listas de filmes e experiências, e `kind` obrigatório em `RatingForm`, `RateButton` e `DeleteEntryButton`. Pendente: teste manual da nota às cegas com a segunda conta e da foto no registro (item "Teste experiência" no espaço).
**Por quê:** no banco a regra cobre todas as portas de entrada de uma vez, inclusive as futuras.
**Alternativas consideradas:** inserir o registro em cada ação (5 lugares, sem atomicidade).
## 2026-12-07 — Plano da 08b-viagens
**Etapa:** 00-princípios
**Decisão:** viagem fica fora de `items`, em `trips` (destino, ida, volta, hospedagem em centavos BRL, notas) com `trip_items` ligando restaurantes e experiências do mesmo espaço (trigger recusa outro espaço e filmes). Sem status "quero/feito": a fase vem das datas no fuso de São Paulo (Sem data, Planejada, Acontecendo, Já fomos). Rota `/viagens` como 5º item da navegação; a página do restaurante e da experiência mostra "Na viagem". Plano em `docs/superpowers/plans/2026-12-07-08b-viagens.md`.
**Por quê:** viagem não tem registros nem nota e junta itens que continuam nas suas frentes.
**Alternativas consideradas:** `kind = 'trip'` em `items` com datas no `metadata` (perde checagem de datas e custo no banco).
## 2026-12-07 — 08a-experiencias implementada
**Etapa:** 08a-experiencias
**Decisão:** frente de experiências em `/experiencias` (listas "Quero fazer" e "Feito", "Nova experiência", detalhe com registros, foto, nota às cegas `{nota}` 1–5, favorito, mover para Quero fazer e apagar) e 4º item "Experiências" na navegação. Cadastro só manual: título, local e link (`http(s)` apenas). Rótulos por tipo em `src/lib/kind-labels.ts` (filme "Apagar sessão", restaurante "Apagar visita", experiência "Apagar registro"). `toggleRewatch` recusa o que não for filme. A recomendação de filme descarta candidatos com o mesmo título normalizado de um filme do espaço (inclui manuais). Migration `20261207171500_experience_ratings_fix.sql` aplicada; a `20261207171212_experience_ratings.sql` foi aplicada vazia por engano e ficou só com um comentário. Home ainda não mostra experiências.
**Por quê:** plano 08a; viagens (08b) vão ligar restaurantes e experiências a um destino.
**Pendências (revisão):** uma RPC `rating_authors` por item nas listas (N+1, igual a filmes); `RatingForm` trata todo kind ≠ restaurante como nota única; `DeleteEntryButton` tem restaurante como padrão.

## 2026-12-07 — Plano da 08a-experiencias e divisão da 08
**Etapa:** 00-princípios
**Decisão:** a 08 se divide em 08a (experiências avulsas) e 08b (viagens, que ligam restaurantes e experiências a um destino). Na 08a a experiência usa `items` com `kind = 'experience'`, cadastro só manual (título, local, link), listas "Quero fazer" / "Feito", registros em `entries` (cada vez que fizeram), nota única `{nota}` 1–5 às cegas (como filme) e favorito; rota `/experiencias` e 4º item na navegação. Entram junto as correções da 06: rótulos por kind num mapa único (`kind-labels.ts`, com "Apagar sessão" no filme), `toggleRewatch` só em filme e recomendação descartando filme já cadastrado à mão pelo título. Depois da 07 (medição em produção): home 0,40 s, `/filmes` 0,18 s, restaurantes 0,13 s, ranking 0,15 s. Plano em `docs/superpowers/plans/2026-12-07-08a-experiencias.md`.
**Por quê:** viagem depende de experiências existirem; separar mantém cada PR pequeno.
## 2026-12-07 — 07-performance implementada
**Etapa:** 07-performance
**Decisão:** linha de base em produção (fetch RSC logado, mediana de 5): home 2,0 s, `/filmes` 1,8 s, detalhe 1,3 s, restaurantes 1,0 s, ranking 1,3 s; funções em `iad1` e Supabase em `sa-east-1`. Correções: `vercel.json` `regions: ["gru1"]` (com o sim do usuário); `getClaims()` no lugar de `getUser()` no proxy, na sessão, em `saveRating`, `saveProfile` e nas rotas `/api/*` (o projeto usa chaves ES256, validação local); função `session_state()` (`security invoker`, migration `20261207130000_session_state.sql`, já aplicada) traz perfil, espaço e membros numa chamada; páginas rodam o `guard` em paralelo com as consultas; detalhe de filme/restaurante em paralelo, com membros da sessão; esqueletos de carregamento nas telas de `(app)`. `timed()` + `PERF_LOG` ficam no código, desligados. `revalidatePath(..., "layout")` nas ações mantido. Depois da revisão: falha em `session_state` vira erro da página (antes mandava ao onboarding) e o espaço é escolhido em ordem fixa (migration `20261207140000_session_state_order.sql`, aplicada). Detalhe de item com id inexistente continua consultando registros e notas em paralelo, de propósito: checar o item antes voltaria a pôr uma espera em série em toda abertura.
**Por quê:** cada tela fazia 6–8 idas em série ao Supabase cruzando EUA ↔ São Paulo.
**Limite:** o preview da Vercel não aceita login (redirect URLs do Supabase só têm localhost e o domínio), então a medição por etapa não foi feita; a medição "depois" é em produção após o merge.

## 2026-12-07 — Etapa 07-performance e renumeração
**Etapa:** 00-princípios
**Decisão:** lentidão em todo o site (cliques > 2 s; adicionar filme ~5 s) vira a etapa `07-performance`, antes das experiências. Experiências e viagens passam a ser 08 e transversais 09. Plano em `docs/superpowers/plans/2026-12-07-07-performance.md`: medir primeiro em preview (`PERF_LOG`), depois sessão em uma consulta (`getUser` hoje roda no proxy e de novo na página, mais 3 consultas em série), `loading.tsx`, consultas em paralelo, revalidação menor e região da Vercel junto do Supabase (só com o sim do usuário). Correção pequena achada no teste da 06 ("Apagar visita" → "Apagar sessão" no filme) vai como primeira tarefa da 08.
**Por quê:** a lentidão afeta todas as frentes e a 08 adicionaria telas sobre a mesma base.

## 2026-12-07 — 06-filmes implementada
**Etapa:** 06-filmes
**Decisão:** frente de Filmes no núcleo de `items` (`kind = 'movie'`): busca no TMDB só no servidor (`lib/tmdb.ts`, token v4, pt-BR, timeout 5 s), `addMovie` recebe só o id do TMDB, cadastro manual (título + ano) quando a busca falha. Listas Quero assistir / Assistidos / Rever / Favoritos. Assistir = `entries` ("Sessões"); nota de 1 a 5 por membro em `ratings` `{nota}`, às cegas, com `ratings_validate` por `kind` (migration `20261207120000_movie_ratings.sql`, já aplicada). O card da lista só mostra a nota de vocês quando todos que avaliaram estão visíveis. Componentes de visita e nota generalizados por `kind` (`RatingSummary` usa `externalRating`/`externalLabel`). Ações compartilhadas revalidam a frente pelo `kind`. "Filme para hoje" na home: gêneros dos **favoritos do espaço** (não as notas de cada um, para ser o mesmo filme para os dois) ou tendências da semana, sem filmes já na lista. Filmes ganham item "Filmes" na barra de navegação.
**Por quê:** execução do plano `2026-12-07-06-filmes.md` e revisão final.
**Pendências conhecidas:** recomendação pode sugerir um filme cadastrado à mão; `toggleRewatch` aceita restaurante (inofensivo).

## 2026-12-07 — Plano da 06-filmes
**Etapa:** 00-princípios
**Decisão:** plano em `docs/superpowers/plans/2026-12-07-06-filmes.md`, branch `06-filmes` (o número 05 já foi usado). Filmes usam o núcleo: `items` `kind = 'movie'`, assistir = `entries`, nota = `ratings` `{nota}` 1–5 com nota às cegas; `ratings_validate` passa a validar por `kind`. Listas: Quero assistir (`want`), Assistidos (`done`), Rever (`rewatch`), Favoritos (`favorite`). TMDB só no servidor (`lib/tmdb.ts`, token v4 em `TMDB_API_KEY`, pt-BR); `addMovie` recebe só o id do TMDB e busca os dados no servidor. Recomendação na home: gêneros dos favoritos/bem avaliados ou tendências da semana, sem filmes já na lista, um por dia por espaço. Cadastro manual (título + ano) quando o TMDB falha.
**Por quê:** briefing (frente 2); reaproveitar o modelo único de itens e as telas de visita e nota.
**Alternativas consideradas:** nota 0–10 como o TMDB; tabela própria de filmes.

## 2026-12-07 — 04-branding implementada
**Etapa:** 04-branding
**Decisão:** marca aplicada em todo o app. `profiles.shape` (6 formas, padrão `hexagono`; quem entrou no espaço de outra pessoa virou `flor`) e cores migradas para `PROFILE_COLORS`. `invite_preview` devolve `shape`. Escala `--user-*` gerada com mistura em 0–1 (é o que bate com `tokens.css`; a de `docs/brand/theme.ts` erra o azul-700 por 1). `userThemeStyle` também injeta `--primary`, `--primary-soft`, `--primary-strong` e `--ring`; `authorColor(null)` cai em `var(--primary)`. Tokens em `src/styles/tokens.css`; raios só no `@theme` (`rounded-lg` 16 botão/input, `rounded-xl` 20 card, `rounded-full` chip). Botão `lg` segue a spec (16/600, h-14); `default` fica h-10. A variante `outline` é o botão secundário da marca. Avatar do autor nas visitas (28 px) e nas notas (20 px), sem mostrar a nota escondida. `/perfil` em `(app)`, aberto pelo símbolo da dupla na home. Login com símbolo oficial e wordmark. Favicon `icon.svg`; ícones PWA da marca; maskable gerado com o símbolo a 75%; `theme_color`/`background_color` `#111114`. A barra do iPhone continua `default`, porque `black-translucent` jogaria o conteúdo para baixo dela.
**Migrations:** `20261207100000_brand_profile.sql` já foi aplicada. `20261207110000_drop_profile_icon.sql` só deve ser aplicada **depois do merge**: ela repete a troca de cores para quem fez onboarding nesse intervalo e remove `profiles.icon`. Depois de aplicar, rodar `db:types`.
**Por quê:** execução do plano `2026-12-05-04-branding.md` e revisão final.

## 2026-12-06 — Plano da 04-branding revisado
**Etapa:** 00-princípios
**Decisão:** plano `2026-12-05-04-branding.md` revisado sobre a `main` com a 05 mesclada: caminhos em `src/app/(app)/`, `/perfil` dentro de `(app)`, avatar também nas notas da 05 (`rating-summary`) sem revelar nota escondida, `invite_preview` recriada com drop/create, fim da etapa por push + PR (sem merge, sem crédito a ferramentas). Plano commitado na branch `04-branding`.
**Por quê:** o plano original era anterior à 03-geoapify, à 05 e à regra de PR.

## 2026-12-06 — PR no nome do usuário, merge pelo usuário
**Etapa:** 05-experiencia-restaurantes
**Decisão:** toda alteração vai para o GitHub na branch da etapa. O fork abre o PR com `gh pr create` (GitHub CLI instalado e logado na conta do usuário), e o usuário revisa e faz o merge na `main`. O fork nunca faz merge. Commits e PRs ficam no nome do usuário: sem coautoria e sem crédito a ferramentas.
**Por quê:** o usuário revisa e mescla pelo GitHub, inclusive fora do computador, e o histórico do repositório público fica no nome dele.

## 2026-12-06 — 05-experiencia-restaurantes implementada
**Etapa:** 05-experiencia-restaurantes
**Decisão:** nota às cegas pela policy de select de `ratings` (`has_rated`) mais `rating_authors(item_id)`, que diz quem avaliou sem mostrar a nota. A tela mostra "<nome> já avaliou · avalie para ver a nota", e a nota de vocês fica "–" enquanto houver nota escondida. `saveRating` devolve `revealed` e a tela mostra "Notas reveladas!" por 4 s. Cada nota aparece na cor do autor (fallback `--primary`), com barra. Pódio 2-1-3 no ranking, e a lista segue a partir do 4º. A migration `20261207021121_ratings_blind.sql` foi aplicada vazia por engano e ficou no histórico; o conteúdo está em `20261207021500_ratings_blind_rls.sql`.
**Por quê:** plano 05 (prioridade Alta da ideia de experiência).

## 2026-12-06 — Plano da 05-experiencia-restaurantes
**Etapa:** 00-princípios
**Decisão:** plano em `docs/superpowers/plans/2026-12-06-05-experiencia-restaurantes.md`, cobrindo só a prioridade Alta da ideia (`docs/ideias/2026-12-06-experiencia-restaurantes.md`): nota às cegas, notas na cor de cada pessoa e pódio. A nota às cegas fica no RLS de `ratings`: vejo a do outro só se avaliei o mesmo item (revelação derivada, por item, sem estado gravado). Quem não avaliou não vê a nota do outro nem no ranking. Pódio na ordem 2-1-3, e a lista continua a partir do 4º.
**Por quê:** é o bloco barato que reforça o "nosso"; a revelação imposta no banco não vaza por nenhum caminho.
**Alternativas consideradas:** estado "revelado" por visita; esconder só na interface.

## 2026-12-06 — Geoapify implementado
**Etapa:** 03-geoapify
**Decisão:** busca em `src/lib/places/` com provedores `geoapify` (padrão) e `google`, escolhidos por `PLACES_PROVIDER`. A chave do cache da busca inclui o provedor. A `category` real do Geoapify pode vir como "a;b" e é separada. Lugares sem foto usam um placeholder neutro, e a busca mostra "Dados © OpenStreetMap". Nota do Google editável à mão na página do restaurante. Corrigido o erro de lint do ranking (numeração calculada antes do render).
**Por quê:** execução do plano `2026-12-06-03-geoapify.md` e achados do teste com a chave real e da revisão final.
**Observação:** com `PLACES_BIAS` na região do espaço, o OpenStreetMap tem poucos restaurantes cadastrados em cidades menores; o cadastro manual continua sendo o caminho principal nesses casos.

## 2026-12-06 — Busca de restaurantes pelo Geoapify
**Etapa:** 00-princípios
**Decisão:** a busca de restaurantes passa a usar o **Geoapify** (dados do OpenStreetMap, grátis, sem cartão) no lugar do Google Places. O código do Google fica no repo; `PLACES_PROVIDER` (`geoapify` padrão, ou `google`) escolhe o provedor, e voltar ao Google é colocar a chave e trocar a variável. Lugares do Geoapify não têm foto nem nota pública: a nota do Google pode ser digitada à mão (0–5, 1 casa) e o ranking continua comparando quando houver. `items.source` ganha `geoapify`. Viés de cidade por `PLACES_BIAS` (sem cidade no código). Plano em `docs/superpowers/plans/2026-12-06-03-geoapify.md`, branch `03-geoapify` a partir da `03b-restaurantes`; substitui a Task 6 da 03a, e o merge leva 03a + 03b + a troca juntos.
**Por quê:** o Google Places exige pré-pagamento de R$ 170 para ativar o faturamento no Brasil. Copiar dados do Google para o banco por conta própria viola os termos do Google Maps.
**Alternativas consideradas:** pagar o pré-pagamento (vira saldo); só cadastro manual.

## 2026-12-05 — Marca oficial e etapa 04-branding
**Etapa:** 00-princípios
**Decisão:** kit de marca em `docs/brand/` (design system, tokens, tema, formas dos personagens, assets); o Figma é a fonte da verdade e divergências vêm para cá. Nova etapa `04-branding`, depois da 03b; filmes passa a ser 05, experiências 06 e transversais 07. Muda decisões anteriores: paleta de perfil passa a ser a de `PROFILE_COLORS` (azul `#2563EB`, rosa `#FF2FD0`…), com migração das cores salvas; o emoji do perfil vira **forma de personagem** (`profiles.shape`) e a coluna `icon` sai; símbolo de dois pontos vira o símbolo da dupla (`PairMark`); texto sobre `--primary` sempre branco (antes: claro/escuro por contraste), aceitando contraste baixo no amarelo e ciano como na spec; tema claro fixo até haver tokens escuros; fontes Instrument Serif/Sans; PWA com fundo `#111114`.
**Por quê:** identidade visual definida no Figma pelo usuário.
**Alternativas consideradas:** aplicar a marca dentro da 03b (descartado: 03b já em execução).

## 2026-12-05 — 03a sem a chave do Places até o fim
**Etapa:** 00-princípios
**Decisão:** na 03a, a `GOOGLE_PLACES_API_KEY` entra só na Task 6. Antes disso o proxy do Places é testado com `fetch` mockado e, sem chave, a busca responde 503 com fallback para cadastro manual.
**Por quê:** permitir executar a etapa sem o usuário presente; o fallback sem chave já é comportamento exigido.

## 2026-12-05 — Planos da 03-restaurantes (03a e 03b)
**Etapa:** 00-princípios
**Decisão:** etapa dividida em `03a-restaurantes` (items, entries, busca Places, listas, visitas com foto) e `03b-restaurantes` (avaliação, ranking, pontos negativos, tags), cada uma com plano, branch e merge próprios. Regras: um lugar do Google só uma vez por espaço; registrar visita move o item para "Já fomos"; fotos em bucket privado até 5 MB com URL assinada; busca no Places só ao enviar (custo); critérios 1–5, uma avaliação por membro (upsert), consistência só com ≥ 3 visitas validada também no banco; nota do espaço = média das notas dos membros; tiers Top ≥ 4,5, Ótimo ≥ 4,0, Bom ≥ 3,0, Ok ≥ 2,0, Evitar < 2,0; até 8 tags minúsculas por item.
**Por quê:** etapa grande demais para um ciclo; a 03a já entrega uso real e a 03b depende das visitas.
**Alternativas consideradas:** uma etapa única; nota do espaço por média de todos os critérios juntos.

## 2026-12-05 — Ajustes do teste ponta a ponta da 02-auth
**Etapa:** 02-auth
**Decisão:** Redirect URLs do Supabase com curinga (`http://localhost:3000/**`, `https://twodo.paulosoarespy.com/**`), porque o retorno do login leva `?next=`. Membros do espaço carregados em duas consultas (`fetchMembers`), pois `space_members.user_id` referencia `auth.users` e o PostgREST não junta com `profiles`. Sessão marcada com `connection()` (o client do Supabase lê o relógio). Corrigido `--font-sans` que apontava para si mesmo (bug do 01-setup).
**Por quê:** encontrados no teste com duas contas Google reais.

## 2026-12-05 — 02-auth implementada
**Etapa:** 02-auth
**Decisão:** guarda de rota por página (`guard(path)` em `<Suspense>`), sem layout `(app)` com redirecionamento. Tema injetado por `<style>` em `<Suspense>`; `themeColor` da barra do iPhone fica no azul padrão. `invite_preview` retorna também `is_full`. Onboarding com radios nativos. Testes de integração em `tests/integration` (`npm run test:integration`), contra o projeto na nuvem, exigem `SUPABASE_SERVICE_ROLE_KEY` (chave `sb_secret_`). `db:push` usa `--remote`.
**Por quê:** Next 16 com `cacheComponents` não deixa ler cookies fora de Suspense; `generateViewport` com sessão bloqueia o prerender.
**Alternativas consideradas:** `instant = false` no layout raiz (tudo bloqueante).

## 2026-12-05 — Domínio próprio
**Etapa:** 00-princípios
**Decisão:** produção em `https://twodo.paulosoarespy.com` (subdomínio do domínio no Cloudflare, CNAME para a Vercel com proxy desligado). Entra como Task 0 da 02-auth, antes do login com Google, que usa esse endereço nas URLs de retorno.
**Por quê:** endereço definitivo antes de configurar OAuth evita refazer a configuração no Google e no Supabase.

## 2026-12-05 — Plano da 02-auth
**Etapa:** 00-princípios
**Decisão:** plano em `docs/superpowers/plans/2026-12-05-02-auth.md`. Um espaço por pessoa no MVP (`unique(user_id)` em `space_members`). Criar/entrar em espaço só por funções Postgres `security definer` (`create_space`, `join_space`, `invite_preview`). Convite = link `/convite/<código de 6 caracteres>`. Paleta fixa de 8 cores e 12 ícones emoji no onboarding. Testes de RLS como testes de integração contra o projeto Supabase na nuvem, com usuários de teste criados e apagados pelo próprio teste.
**Por quê:** quem não é membro não pode ler o espaço pelo RLS, então a entrada precisa de função privilegiada; sem Docker não há banco local para testar RLS.
**Alternativas consideradas:** vários espaços por pessoa (adiado); pgTAP com Supabase local.

## 2026-12-05 — Deploy na Vercel
**Etapa:** 01-setup
**Decisão:** `vercel.json` fixa `framework: nextjs` (o projeto foi importado quando a `main` só tinha docs e a Vercel o detectou como estático). Previews ficam com a proteção padrão da Vercel; por isso o service worker não registra em preview (o `sw.js` é redirecionado para o login). PWA é validado no domínio de produção.
**Por quê:** manter previews privados; o PWA funciona em produção (verificado: service worker ativo, manifest ok).
**Alternativas consideradas:** desligar a proteção de preview.

## 2026-12-05 — Setup concluído (01-setup)
**Etapa:** 01-setup
**Decisão:** Next.js 16 (Turbopack) + React 19, Tailwind v4, shadcn/ui (preset base-nova), Vitest + Testing Library. Sessão do Supabase renovada em `src/proxy.ts` (Next 16 renomeou `middleware` para `proxy`). PWA com `@serwist/turbopack`: service worker servido pela rota `/serwist/sw.js` e registrado por `SerwistProvider`, desligado em dev. `getSupabaseEnv()` falha com mensagem clara quando falta variável. Ícones gerados a partir do símbolo de dois pontos.
**Por quê:** versões atuais na data; `@serwist/next` depende de webpack e o build padrão do Next 16 é Turbopack.
**Alternativas consideradas:** `@serwist/next` com `next build --webpack`.

## 2026-12-05 — Plano do 01-setup
**Etapa:** 00-princípios
**Decisão:** plano em `docs/superpowers/plans/2026-12-05-01-setup.md`. npm como gerenciador; Supabase na nuvem (sem Docker local), migrations via `supabase db push`; Vitest para testes; Serwist desligado em dev; cor primária padrão `#2563EC` até o tema por usuário (02). GitHub e Vercel conectados pelo usuário (sem `gh`/`vercel` CLI na máquina).
**Por quê:** ferramentas disponíveis na máquina e menor atrito no setup.

## 2026-12-05 — Método de desenvolvimento com princípios + forks
**Etapa:** 00-princípios
**Decisão:** sessão 00-princípios centraliza ideias, bugs, validação e planejamento (writing-plans). Cada etapa é um fork com branch própria, executada com executing-plans, e termina com registro aqui + merge na main.
**Por quê:** contexto segmentado por etapa sem perder o histórico; decisions.md mantém forks e sessões novas alinhados.

## 2026-12-05 — Projeto público e multiusuário
**Etapa:** 00-princípios
**Decisão:** app usável por qualquer dupla via login Google; usuários se definem no onboarding (nome, ícone, cor). Sem nomes reais em código ou docs.
**Por quê:** repositório aberto no GitHub, documentando como o projeto foi construído.

## 2026-12-05 — Tema por usuário
**Etapa:** 00-princípios
**Decisão:** a cor escolhida no onboarding vira `--primary` do app para aquele usuário; conteúdo de cada autor aparece na cor dele.
**Por quê:** cada pessoa vê o app "dela" dentro de um espaço compartilhado.

## 2026-12-05 — Stack
**Etapa:** 00-princípios
**Decisão:** Next.js + TypeScript, Tailwind + shadcn/ui, Supabase (Postgres, RLS, Auth Google, Storage), Vercel, PWA.
**Por quê:** um projeto só pra front e back, auth e banco integrados, deploy simples, instalável no iPhone sem loja.
**Alternativas consideradas:** Neon como banco.

## 2026-12-05 — Modelo de dados com `items` único
**Etapa:** 00-princípios
**Decisão:** restaurantes, filmes e experiências ficam numa tabela `items` com `kind`; dados específicos em `metadata` (jsonb). Conteúdo pertence a um `space` de até 2 membros.
**Por quê:** novas frentes entram sem migração estrutural.

## 2026-12-05 — Fontes de dados externas
**Etapa:** 00-princípios
**Decisão:** TMDB para filmes, Google Places para restaurantes e hotéis, sempre via proxy no servidor. Cadastro manual como fallback.
**Por quê:** evitar cadastro manual e proteger as chaves.

## 2026-12-08 — Telas v2 (12b)
**Etapa:** 12b-telas-v2
**Decisão:** Home, listas, detalhes e Viagens passam para o visual v2 com o kit `src/components/kit/`. "Rever" vira a prateleira "Já vimos"; viagem sem foto usa o fundo da categoria; as configurações abrem pela dupla (PairMark) no hero da Home; meta de economia e sugestões continuam na viagem, no visual v2.
**Por quê:** seguir o Figma sem perder funções que já existiam.

## 2026-12-08 — Ajustes de execução da 12b
**Etapa:** 12b-telas-v2
**Decisão:**
- `MovieRecommendation` continua na Home (está no briefing, falta no Figma).
- Match vira linha/link visível só quando há par, fora do menu "...".
- "Perto de vocês" virou "Quero ir": não há dado de localização.
- "Já fomos e amamos" usa o ranking, porque a lista não traz nota.
- Sessões e visitas continuam no `EntryList`; "Marcar como visto" fica na seção Sessões.
- `AddToTrip` é uma folha única, com o que já está na viagem esmaecido; restaurante sai da viagem por um X de vidro no card.
- `PlaceCard` usa `PairMark` de 36 px (abaixo de 32 aparece um personagem só).
- `SearchableList` recebe itens já renderizados (servidor não passa função ao cliente).
- Nova viagem e edição viram `SheetPage` com "fechar" de vidro.
- Home chama `connection()` antes de ler a data de hoje (o build pré-renderizava `new Date()`).
**Por quê:** decisões tomadas ao executar o plano, onde o Figma ou o plano não cobriam o caso.
