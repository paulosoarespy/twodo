# Ideias — experiência dos restaurantes mais interessante

Origem: teste manual da 03-geoapify (2026-12-06). A busca funciona, mas a experiência ficou "funcional demais". Para o 00-princípios priorizar e planejar como etapa própria.

## Problema
O fluxo atual é um formulário: buscar → adicionar → avaliar. Falta emoção, a sensação de algo "nosso" (do casal) e motivo para voltar ao app.

## Ideias, por momento do fluxo

### 1. Descobrir / buscar
- Cartões de resultado maiores, com categoria e distância.
- "Perto de você" usando a localização do celular (bias dinâmico em vez de `PLACES_BIAS` fixo).
- Mapa com os resultados e com os restaurantes já salvos.
- Busca vazia com sugestões ("vocês ainda não foram a nenhum japonês").

### 2. Adicionar
- Microanimação de sucesso (confete leve, haptic no celular).
- Item novo entra destacado na lista.
- Aviso para o outro membro: "user_a quer ir em X".

### 3. Escolher onde ir (novo)
- "Roleta" ou sorteio entre os restaurantes de "Quero ir", com filtro por tag.
- Cada um dá match, estilo swipe, e os em comum sobem.

### 4. Visitar e avaliar
- A visita vira um "momento": foto grande, data e quem foi.
- **Nota às cegas:** cada um avalia sem ver a do outro, e as duas aparecem juntas (revelação).
- Cores de cada pessoa (`profiles.color`) nas notas.

### 5. Ranking e memória
- Pódio com os 3 primeiros.
- Linha do tempo das visitas com fotos (álbum do casal).
- Conquistas simples: "10 restaurantes", "5 categorias diferentes".
- Comparação: onde vocês mais discordam.

## Sugestão de priorização (para discutir)
| Prioridade | Itens | Por quê |
|---|---|---|
| Alta | Nota às cegas, cores por pessoa, pódio | Baratos e reforçam o "nosso" |
| Média | Microanimações, "perto de você", sorteio | Bom ganho com esforço moderado |
| Baixa | Mapa, conquistas, linha do tempo, swipe | Maiores; avaliar depois de usar o app |

## Perguntas em aberto
- A nota às cegas muda o modelo de dados (o estado "revelado" fica por visita?).
- Notificações exigem push (PWA), que ainda não existe.
- Localização do celular: pedir permissão já na busca ou só quando a pessoa tocar em "perto de mim"?
