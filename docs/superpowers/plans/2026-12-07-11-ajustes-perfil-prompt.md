# Prompt para a aba do fork 11-ajustes

Cole na aba do fork que está fazendo a 11:

```
Continue na branch 11-ajustes. Antes de fechar (Task 7), execute a Task 8 do plano
docs/superpowers/plans/2026-12-07-11-ajustes-perfil.md com a skill superpowers:executing-plans, no modo Native.

Contexto: o usuário apagou o próprio perfil em `profiles` para testar com outra conta. Agora o onboarding
dele entra em ciclo: salva, volta para "Quem é você?" e não mostra erro. A causa é o `update` em `saveProfile`,
que afeta 0 linhas quando o perfil não existe.

Aplique a migration com npm run db:push assim que ela passar no teste e me avise na hora: isso já libera
a conta travada em produção, antes do merge.

Depois faça a Task 7 do plano principal (fechamento), registrando também esta correção no decisions.md e no PR.
Push e PR com gh pr create, sem Co-Authored-By nos commits e sem "Generated with Claude Code". Não faça merge.
```
