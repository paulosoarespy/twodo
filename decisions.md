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
