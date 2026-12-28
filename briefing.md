# TwoDo — Briefing

## O que é
TwoDo é um PWA para **duas pessoas** (um casal, amigos, colegas de casa) guardarem e organizarem juntas o que querem viver: restaurantes, filmes e experiências/viagens. Substitui a lista solta no bloco de notas por algo visual, compartilhado e com histórico.

Qualquer pessoa pode usar: entra com Google, cria um **espaço** e convida a outra pessoa. Tudo dentro do espaço é compartilhado entre os dois, e cada ação registra **quem fez**.

## Princípios do produto
- **Simples primeiro.** Foco em cadastrar e consultar rápido. Funções lúdicas (match, sorteio) são secundárias e discretas.
- **Dados vêm de fora sempre que possível.** Filmes via TMDB, restaurantes via Google Places. Cadastro manual só como fallback.
- **Cada ação tem autor.** Comentário, nota, visita, foto: sempre com o usuário que fez.
- **Pessoal sem ser exclusivo.** Nenhum nome real no código; cada usuário se define no onboarding.
- **Extensível.** Novas frentes (ex.: livros, séries) devem caber sem refatorar o núcleo.

## Usuários e identidade
- Login com Google.
- **Onboarding no primeiro login:** nome de exibição, personagem (forma) e cor. Dá para trocar depois em `/configuracoes` (Ajustes), aberta pela dupla na Home, onde também se escolhe forma ou foto, sai da conta, apaga a conta, sai do espaço ou (quem criou) remove o par.
- **Tema por usuário:** a cor escolhida vira a cor primária do app para quem está logado (botões primários, destaques, estados ativos). Cada pessoa vê o app na sua cor.
- No conteúdo compartilhado, cada autor aparece com seu personagem na cor dele (ex.: visita e nota com o avatar do autor).
- Na documentação e no código, os usuários são sempre genéricos: `user_a`, `user_b`, `member`, `author`.

## Frentes (MVP)

### 1. Restaurantes
- Abas **Já fomos** e **Quero ir**.
- Busca via Google Places (nome, endereço, foto, nota do Google, categoria).
- **Cadastro manual** para lugares fora do Google.
- **Visitas:** cada visita tem data, autor, prato pedido, comentário e foto opcional. Conta o nº de visitas.
- **Avaliação do espaço:** ambiente, comida, atendimento e **consistência** (bloqueada até 3 visitas registradas).
- Registro de pontos negativos / experiências ruins.
- **Ranking** de todos os restaurantes (tiers: top, bom...) comparando a nota do espaço com a nota do Google.
- Categorias/tags.
- Favoritos.

### 2. Filmes
- Busca via TMDB: pôster, sinopse, gênero, nota pública.
- Listas: **Quero assistir**, **Assistidos**, **Rever**, **Favoritos**.
- Nota própria de cada membro (média de fotografia, música, suspense, atores e plot twist; suspense e plot twist aceitam "não se aplica") + comentário + foto opcional ao marcar como assistido.
- **Recomendação ao abrir o app**, mesmo com lista vazia (tendências do TMDB / baseado nos gêneros favoritos).

### 3. Experiências e viagens
- Experiências avulsas (ex.: nadar com golfinhos) com status quero fazer / feito.
- **Viagem:** destino, datas, custo de hospedagem, restaurantes e experiências desejadas no destino.
- Sugestões automáticas de restaurantes e hotéis no destino (Geoapify ou Google Places) (feita na 10).
- **Meta de economia:** valor-alvo, aportes registrados por membro e gráfico de progresso (feita na 10).

## Funções transversais
- **Linha do tempo** do espaço: tudo que viveram, em ordem cronológica (visitas, filmes, experiências).
- **"Decide por nós":** sorteia um item de uma lista "quero" (filme pra hoje, restaurante pro jantar).
- **Modo match** (secundário): cada um curte/descarta itens e o app mostra o que deu match.

## Fora do escopo (por enquanto)
- App nativo / publicação em loja.
- Mais de 2 membros por espaço.
- Frentes customizáveis pelo usuário (arquitetura deve permitir, UI fica para depois).
- Rede social / perfis públicos.

## Ordem sugerida de entrega
1. Setup (repo, Next.js, Supabase, Vercel, PWA)
2. Auth + onboarding + espaço/convite + tema por usuário
3. Restaurantes (03a e 03b)
4. Branding (marca oficial, personagens)
5. Experiência dos restaurantes (nota às cegas, pódio)
6. Filmes
7. Performance
8. Experiências e viagens: 08a experiências avulsas e 08b viagens (feitas)
9. Linha do tempo, decide por nós, match (feita)
10. Viagens: sugestões no destino e meta de economia (feita)
11. Ajustes das revisões (feita)
12. Design v2: fundação, telas e fluxos (12a, 12b, 12c, feitas)
13. Perfil e configurações: foto, sair do espaço, apagar conta (feita)

## Identidade visual
- Nome: **TwoDo**.
- Personagens: seis formas (hexágono, flor, círculo, quadrado, triângulo, gota) com dois olhinhos brancos; cada pessoa escolhe a sua.
- Símbolo da dupla: os dois personagens lado a lado, cada um na cor de um membro. Logo oficial: hexágono azul + flor rosa.
- Visual moderno e minimalista, baseado em componentes de biblioteca (shadcn/ui).
- Paleta de perfil (8 cores): Azul `#2563EB`, Rosa `#FF2FD0`, Verde, Laranja, Roxo, Amarelo, Ciano e Vermelho. Fonte Inter (v2, desde a 12a). Kit completo em `docs/brand/`.

## Projeto aberto
O repositório será público. Além do app, ele documenta **como foi construído**: decisões em `decisions.md`, arquitetura em `arquitetura.md` e o método de desenvolvimento em `AGENTS.md`.
