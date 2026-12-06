# TwoDo — Design system

Guia de marca e interface para o desenvolvimento. A fonte da verdade visual é o Figma (página **Branding**, frame "TwoDo — Manual da marca", coleção de variáveis "TwoDo / Cores"). Este arquivo e os tokens devem refletir o Figma; se divergirem, o Figma vence e a divergência vai para o `decisions.md`.

## Arquivos
| Arquivo | Para quê |
|---|---|
| `tokens.css` | Cores, tipografia e raios como CSS variables (compatível com shadcn/ui). Importar em `globals.css`. |
| `theme.ts` | Gera a escala da cor do usuário e as variables que o layout injeta. Paleta de cores de perfil. |
| `avatar-shapes.ts` | Paths SVG das formas dos personagens e dos olhos. Base do componente `<Avatar>` e do símbolo da dupla. |
| `assets/simbolo.svg` | Símbolo oficial (hexágono azul + flor rosa). |
| `assets/wordmark.svg` | Wordmark "twodo" em `currentColor`. |
| `assets/personagem-*.svg` | Personagens soltos. |
| `assets/icone-app.svg` | Base do ícone do app (1024, fundo escuro). Gerar PNGs 180/192/512 a partir dele. |
| `assets/favicon.svg` | Favicon (um personagem só). |

Sugestão de destino no repo: `src/styles/tokens.css`, `src/lib/theme.ts`, `src/lib/avatar-shapes.ts`, `public/brand/*.svg`.

## Conceito
O símbolo são **dois personagens** lado a lado, cada um com dois olhinhos. Cada personagem é uma pessoa da dupla. O wordmark junta "two" em serifa leve com "do" em itálico pesado.

No app isso vira sistema: cada usuário escolhe **forma + cor + nome** no onboarding. O personagem dele é o avatar e marca tudo o que ele registra.

## Logo
- **Horizontal** (padrão), **empilhada** (splash, quadrados), **símbolo** (ícone, favicon), **wordmark**.
- **Flat** é o padrão de interface. **Com brilho** (efeito vidro) só em ícone do app, splash e marketing, nunca abaixo de 48 px.
- Área de proteção: 1x, sendo x a altura de um olho.
- Mínimos: símbolo duplo ≥ 32 px de largura; em 16–20 px use um personagem só.
- Não fazer: distorcer, trocar as cores do logo oficial, usar em fundo sem contraste, girar.

## Cores
- `azul/500 #2563EB` (personagem hexágono) e `rosa/500 #FF2FD0` (personagem flor). Escalas 50–900 em `tokens.css`.
- Neutros: `neutro/900 #111114` é texto e fundo escuro; `neutro/50 #F7F7F9` é fundo de cards.
- Estados: sucesso `#12B76A`, alerta `#F79009`, erro `#F04438`, info `#2E90FA`.

### Cor por usuário (regra principal)
1. Cor fica em `profiles.color` (hex de `PROFILE_COLORS`).
2. O layout raiz chama `userThemeStyle(profile.color)` e injeta as variables `--user-*` no `<html>`.
3. `--primary` = `--user-500`. Botão primário, tab ativa, ring de foco, ícones ativos usam `--primary`.
4. Texto sobre `--primary` é **branco**, semibold, ≥ 14 px.
5. Texto ou link colorido sobre fundo claro usa `--primary-strong` (`--user-700`), não o 500 (rosa 500 não tem contraste suficiente para texto).
6. Badges e fundos suaves usam `--primary-soft` (`--user-100`) com texto `--primary-strong`.
7. Conteúdo de outro autor (comentário, visita, nota) usa a cor **do autor** via `authorColor()`, nunca a do usuário logado.
8. Nunca hardcodar azul/rosa em componente de interface; só no logo oficial.

## Tipografia
- **Instrument Serif** (itálico): títulos de tela, nomes de listas, momentos afetivos.
- **Instrument Sans** 400/500/600: toda a interface.
- Escala: display 56/60 serif itálico · título 1 40/44 serif itálico · título 2 28/34 sans 600 · título 3 20/28 sans 600 · corpo 16/24 · pequeno 14/20 · legenda 12/16 medium, caixa alta, +4%.
- Carregar com `next/font/google`.

## Personagens / avatares
- Formas: `hexagono`, `flor` (do logo), `circulo`, `quadrado`, `triangulo`, `gota`.
- Cores de perfil: Azul, Rosa, Verde, Laranja, Roxo, Amarelo, Ciano, Vermelho (`PROFILE_COLORS`).
- Olhos sempre brancos, mesma posição em todas as formas.
- Componente `<Avatar shape color size />` renderiza SVG inline com `SHAPES` + `EYES`.
- **Símbolo da dupla**: `<PairMark a b />` posiciona os dois avatares com `PAIR_LAYOUT` (B por cima). Aparece no topo da home do espaço.

## Componentes base (shadcn/ui)
| Elemento | Especificação |
|---|---|
| Botão primário | fundo `--primary`, texto branco 16/600, raio 16, padding vertical 16 |
| Botão secundário | contorno 1.5 px `--primary`, texto `--primary-strong` |
| Tabs / chips | raio 999, ativo = `--primary` + texto branco; inativo = `neutro/100` + texto `neutro/900` |
| Card | fundo `neutro/50`, raio 20, padding 16, sem sombra |
| Badge | fundo `--primary-soft`, texto `--primary-strong` 12/600, raio 999 |
| Input | borda `neutro/200`, raio 16, foco com ring `--primary` |
| Comentário | avatar do autor (28 px) + texto 14 |

## Ícone e PWA
- Ícone: `assets/icone-app.svg`. Exportar PNG 180 (apple-touch-icon), 192 e 512 (manifest). A versão com brilho pode ser exportada do Figma para o ícone final.
- `manifest.webmanifest`: `background_color #111114`, `theme_color #111114`.
- Splash: fundo `#111114`, símbolo com brilho + wordmark branco, empilhados.
- Favicon: `assets/favicon.svg`.
