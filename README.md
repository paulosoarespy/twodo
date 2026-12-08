<p align="center">
  <img src="docs/brand/assets/wordmark.svg" alt="TwoDo" height="64">
</p>

<p align="center">
  PWA para duas pessoas guardarem juntas o que querem viver: restaurantes, filmes, experiências e viagens.
  <br>
  <a href="https://twodo.paulosoarespy.com"><strong>Abrir o app</strong></a>
</p>

---

## Funcionalidades

- **Espaço compartilhado**: login com Google, convite para a segunda pessoa e registro de autoria em cada ação.
- **Restaurantes**: busca via Geoapify ou Google Places, visitas com prato, comentário e foto, avaliação por critério e ranking comparado com a nota do Google.
- **Filmes**: busca no TMDB, listas (quero assistir, assistidos, rever, favoritos) e nota de cada membro.
- **Experiências e viagens**: destino, datas, custos, sugestões de restaurantes e hotéis no destino e meta de economia com aportes por membro.
- **Funções transversais**: linha do tempo do espaço, sorteio ("decide por nós") e modo match.
- **Tema por usuário**: cada pessoa escolhe personagem e cor, e o app assume a cor de quem está logado.

## Arquitetura

| Camada | Tecnologia |
|---|---|
| Front e back | Next.js 16 (App Router, Server Actions) e TypeScript |
| UI | Tailwind CSS e shadcn/ui |
| Banco, auth e storage | Supabase (Postgres com RLS, Auth Google, Storage) |
| APIs externas | TMDB, Geoapify e Google Places, chamadas só pelo servidor (`/api/*`) |
| PWA | manifest e service worker com Serwist |
| Deploy | Vercel |

- Isolamento de dados por espaço garantido com Row Level Security no Postgres (22 migrations).
- Chaves de API nunca chegam ao cliente.
- 80 arquivos de teste com Vitest, além de testes de integração.

Detalhes em [`arquitetura.md`](arquitetura.md).

## Processo

O app foi desenvolvido com Claude Code, com cada etapa planejada e registrada:

- [`briefing.md`](briefing.md): produto, princípios e escopo
- [`decisions.md`](decisions.md): log de decisões
- [`docs/superpowers/plans/`](docs/superpowers/plans/): plano de cada etapa (16 planos)
- [`docs/brand/`](docs/brand/): identidade visual, tokens e design system
- [`CLAUDE.md`](CLAUDE.md): método de trabalho

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencher com os dados do seu projeto Supabase
npm run dev
```

No deploy (Vercel), cadastre as mesmas variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` nas Environment Variables do projeto. Sem elas, todas as páginas respondem erro 500 (a mensagem com o nome da variável aparece no log). `twodo-prod` no `.claude/launch.json` exige `npm run build` antes.

```bash
npm test           # testes unitários
npm run typecheck  # checagem de tipos
```
