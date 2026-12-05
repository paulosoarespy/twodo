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

No deploy (Vercel), cadastre as mesmas variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` nas Environment Variables do projeto — sem elas todas as páginas respondem erro 500 (a mensagem com o nome da variável aparece no log). `twodo-prod` no `.claude/launch.json` exige `npm run build` antes.

Stack: Next.js, TypeScript, Tailwind + shadcn/ui, Supabase, Vercel.
