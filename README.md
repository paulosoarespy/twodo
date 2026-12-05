# TwoDo

PWA para duas pessoas guardarem juntas o que querem viver: restaurantes, filmes e experiências.

Este repositório também documenta **como o app foi construído**:
- [`briefing.md`](briefing.md) — o produto
- [`arquitetura.md`](arquitetura.md) — stack, modelo de dados e fluxos
- [`decisions.md`](decisions.md) — log de decisões
- [`CLAUDE.md`](CLAUDE.md) — método de trabalho e comandos
- [`docs/superpowers/plans/`](docs/superpowers/plans/) — plano de cada etapa

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencher com os dados do seu projeto Supabase
npm run dev
```

Stack: Next.js, TypeScript, Tailwind + shadcn/ui, Supabase, Vercel.
