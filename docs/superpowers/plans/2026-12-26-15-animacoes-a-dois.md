# 15 · Animações a dois (baralho do match e comemorações) — Plano de implementação

> **Para quem executa:** use `superpowers:executing-plans`, tarefa por tarefa (fork do 00-princípios). O código abaixo já foi testado numa cópia da `main` em `7297ed2`: copie os valores, não ajuste curvas nem durações por conta própria.

**Objetivo:**
1. No match, o próximo item já aparece no card de trás e cresce enquanto o da frente sai.
2. "Deu match!" e "Agora é a dois" ganham entrada: os dois personagens chegam cada um do seu lado.

**Branch:** `15-animacoes-a-dois`, a partir da `main` atualizada. Sem migration e sem dependência nova.

## Problemas de hoje
- **Card que volta:** o `<article>` do baralho é reaproveitado sem `key`. Medido no navegador: ao tocar em "Quero", o item 2 começa em 420 px à direita e desliza de volta por 300 ms, como se o card que saiu tivesse retornado.
- **Card de trás vazio:** é um retângulo branco, sem o próximo item.
- **Erro que pula o card:** se `swipeItem` responde com erro antes dos 300 ms da saída, o baralho avança mesmo assim. Confirmado por teste.
- **Comemorações:** só o confete se move; o resto surge pronto.

## Valores
| Elemento | Animação |
|---|---|
| Card de trás | `scale(0.95)` a `scale(1)`, 300 ms, `cubic-bezier(0.32, 0.72, 0, 1)` (a mesma curva da saída) |
| Fundo da comemoração | opacidade, 200 ms, `cubic-bezier(0.23, 1, 0.32, 1)` |
| Personagens | 24 px do próprio lado e `scale(0.95)` até o lugar, mola de 500 ms com bounce 0.2 em `linear()`; opacidade em 200 ms |
| Título, texto e pôster | `translateY(8px)` e opacidade, 300 ms, atraso de 80 ms |
| Movimento reduzido | baralho: só o fade da saída, 200 ms; comemorações: só fades de 200 ms |

## Restrições
- Animar só `transform` e `opacity`.
- Não mudar o gesto (`use-swipe.ts`), a saída de 300 ms nem o confete.
- Os botões não têm atraso próprio: ficam tocáveis desde o início.
- `PairMark` sem `entrance` (Home, card de lugar) não anima.
- Nada de `scale` no toque dos botões (decisão da 12a).

## Foco de revisão
1. O card de trás vira o da frente **sem ser recriado** (mesma `key`, card de trás antes no DOM).
2. O card de trás não recebe toque nem aparece para o leitor de tela.
3. Os personagens não são cortados nas bordas durante a entrada (`overflow="visible"` no SVG).

---

### Tarefa 1: Baralho do match
**Arquivos:** Modificar `src/components/match/swipe-deck.tsx`; Teste `src/components/match/swipe-deck.test.tsx`.
- [ ] **Passo 1: Testes que falham**

```diff
diff --git a/src/components/match/swipe-deck.test.tsx b/src/components/match/swipe-deck.test.tsx
index 418edb8..382eff2 100644
--- a/src/components/match/swipe-deck.test.tsx
+++ b/src/components/match/swipe-deck.test.tsx
@@ -49,6 +49,26 @@ describe("SwipeDeck", () => {
     await waitFor(() => expect(screen.getByRole("heading", { name: "Item 1" })).toBeInTheDocument());
   });
 
+  it("o card de trás já mostra o próximo e vira o da frente sem ser recriado", async () => {
+    render(<SwipeDeck {...pair} kind="movie" items={[item("1"), item("2"), item("3")]} />);
+    const back = screen.getByText("Item 2").closest("article")!;
+    expect(back).toHaveAttribute("aria-hidden", "true");
+    expect(back.style.transform).toBe("scale(0.95)");
+    await userEvent.click(screen.getByRole("button", { name: "Quero" }));
+    expect(back.style.transform).toBe("scale(1)");
+    expect((await screen.findByRole("heading", { name: "Item 2" })).closest("article")).toBe(back);
+    expect(screen.getByText("Item 3").closest("article")).toHaveAttribute("aria-hidden", "true");
+  });
+
+  it("erro antes do fim da saída não pula o card", async () => {
+    vi.mocked(swipeItem).mockResolvedValue({ error: "Sem conexão." });
+    render(<SwipeDeck {...pair} kind="movie" items={[item("1"), item("2")]} />);
+    await userEvent.click(screen.getByRole("button", { name: "Passar" }));
+    await new Promise((r) => setTimeout(r, 400));
+    expect(screen.getByRole("heading", { name: "Item 1" })).toBeInTheDocument();
+    expect(screen.queryByRole("heading", { name: "Item 2" })).toBeNull();
+  });
+
   it("fila vazia mostra o fim", () => {
     render(<SwipeDeck {...pair} kind="movie" items={[]} />);
     expect(screen.getByText("Vocês já passaram por tudo. Novos itens aparecem aqui.")).toBeInTheDocument();
```

- [ ] **Passo 2:** `npm test -- swipe-deck`. Esperado: os 2 testes novos falham e os 5 antigos passam.
- [ ] **Passo 3: Implementar**

```diff
diff --git a/src/components/match/swipe-deck.tsx b/src/components/match/swipe-deck.tsx
index 2683d0b..6196afa 100644
--- a/src/components/match/swipe-deck.tsx
+++ b/src/components/match/swipe-deck.tsx
@@ -1,7 +1,7 @@
 "use client";
 
 import { Heart, X } from "lucide-react";
-import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
+import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type CSSProperties } from "react";
 import { swipeItem } from "@/actions/match";
 import { Button } from "@/components/ui/button";
 import type { AvatarShape } from "@/lib/avatar-shapes";
@@ -26,6 +26,50 @@ function subscribe(cb: () => void) {
 const useReducedMotion = () =>
   useSyncExternalStore(subscribe, () => window.matchMedia?.(REDUCE).matches ?? false, () => false);
 
+/** Um card do baralho. `back` é o de trás: já mostra o próximo item, mas não recebe toque nem leitor de tela. */
+function DeckCard({
+  item,
+  style,
+  stamp = null,
+  bind,
+  back = false,
+}: {
+  item: DeckItem;
+  style: CSSProperties;
+  stamp?: Decision | null;
+  bind?: ReturnType<typeof useSwipe>["bind"];
+  back?: boolean;
+}) {
+  return (
+    <article
+      {...bind}
+      aria-label={item.title}
+      aria-hidden={back || undefined}
+      className={cn(
+        "absolute inset-0 flex touch-pan-y flex-col justify-end overflow-hidden rounded-hero bg-sunken select-none",
+        back ? "pointer-events-none shadow-soft" : "shadow-lifted",
+      )}
+      style={style}
+    >
+      {item.image_url && (
+        // eslint-disable-next-line @next/next/no-img-element
+        <img src={item.image_url} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
+      )}
+      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
+      {stamp && (
+        <DecisionStamp
+          type={stamp}
+          className={cn("absolute top-6", stamp === "like" ? "left-6 -rotate-12" : "right-6 rotate-12")}
+        />
+      )}
+      <div className="relative flex flex-col gap-1 p-6 text-white">
+        <h3 className="text-title-1">{item.title}</h3>
+        {item.subtitle && <p className="text-body text-white/80">{item.subtitle}</p>}
+      </div>
+    </article>
+  );
+}
+
 export function SwipeDeck({
   items,
   kind,
@@ -44,9 +88,11 @@ export function SwipeDeck({
   const [match, setMatch] = useState<DeckItem | null>(null);
   const [exiting, setExiting] = useState<Decision | null>(null);
   const busy = useRef(false);
+  const failed = useRef(false);
   const [, start] = useTransition();
   const reduce = useReducedMotion();
   const current = items[index] ?? null;
+  const next = items[index + 1] ?? null;
 
   const swipe = useSwipe({ onDecide: (d) => choose(d), disabled: !current });
   const { reset } = swipe;
@@ -56,6 +102,7 @@ export function SwipeDeck({
     (choice: Decision) => {
       if (!current || busy.current) return;
       busy.current = true;
+      failed.current = false;
       const at = index;
       const item = current;
       setError(null);
@@ -63,6 +110,7 @@ export function SwipeDeck({
       start(async () => {
         const r = await swipeItem(item.id, choice);
         if (r.error) {
+          failed.current = true;
           setIndex(at);
           setError(r.error);
         } else if (r.matched) {
@@ -70,7 +118,8 @@ export function SwipeDeck({
         }
       });
       setTimeout(() => {
-        setIndex((i) => (i === at ? at + 1 : i));
+        // Erro que chegou antes do fim da saída: o card volta em vez de avançar.
+        if (!failed.current) setIndex((i) => (i === at ? at + 1 : i));
         setExiting(null);
         busy.current = false;
         reset();
@@ -112,31 +161,19 @@ export function SwipeDeck({
       {current ? (
         <>
           <div className="relative h-[520px] w-full max-w-[350px]">
-            {items[index + 1] && (
-              <div aria-hidden="true" className="absolute inset-0 scale-95 rounded-hero bg-card shadow-soft" />
+            {/* O de trás vem antes no DOM e tem a mesma key quando vira o da frente: o React mantém o elemento. */}
+            {next && (
+              <DeckCard
+                key={next.id}
+                item={next}
+                back
+                style={{
+                  transform: exiting || reduce ? "scale(1)" : "scale(0.95)",
+                  transition: reduce ? "none" : `transform ${EXIT_MS}ms ${EASE}`,
+                }}
+              />
             )}
-            <article
-              {...swipe.bind}
-              aria-label={current.title}
-              className="absolute inset-0 flex touch-pan-y flex-col justify-end overflow-hidden rounded-hero bg-sunken shadow-lifted select-none"
-              style={style}
-            >
-              {current.image_url && (
-                // eslint-disable-next-line @next/next/no-img-element
-                <img src={current.image_url} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
-              )}
-              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
-              {stamp && (
-                <DecisionStamp
-                  type={stamp}
-                  className={cn("absolute top-6", stamp === "like" ? "left-6 -rotate-12" : "right-6 rotate-12")}
-                />
-              )}
-              <div className="relative flex flex-col gap-1 p-6 text-white">
-                <h3 className="text-title-1">{current.title}</h3>
-                {current.subtitle && <p className="text-body text-white/80">{current.subtitle}</p>}
-              </div>
-            </article>
+            <DeckCard key={current.id} item={current} stamp={stamp} style={style} bind={swipe.bind} />
           </div>
           <div className="flex items-center gap-6">
             <Button variant="glass" size="icon" aria-label="Passar" className="size-16 shadow-soft" onClick={() => choose("pass")}>
```

- [ ] **Passo 4:** `npm test -- swipe-deck`. Esperado: 7 passam.
- [ ] **Passo 5: Commit.** `feat(match): o próximo card já aparece atrás e cresce na troca`

### Tarefa 2: Entrada das comemorações
**Arquivos:** Modificar `src/app/globals.css`, `src/components/brand/pair-mark.tsx`, `src/components/match/match-celebration.tsx`, `src/components/space/pair-celebration.tsx`; Teste `src/components/brand/brand.test.tsx`.
- [ ] **Passo 1: Teste que falha**

```diff
diff --git a/src/components/brand/brand.test.tsx b/src/components/brand/brand.test.tsx
index bd3a468..3dffc30 100644
--- a/src/components/brand/brand.test.tsx
+++ b/src/components/brand/brand.test.tsx
@@ -35,6 +35,16 @@ describe("PairMark", () => {
     expect(container.querySelector('path[fill="var(--neutro-200)"]')).not.toBeNull();
   });
 
+  it("com entrance, cada personagem vem do seu lado; sem, nada anima", () => {
+    const { container, rerender } = render(<PairMark a={a} size={200} entrance />);
+    const [left, right] = Array.from(container.querySelectorAll<SVGGElement>(".momento-personagem"));
+    expect(parseFloat(left.style.getPropertyValue("--vem-de"))).toBeLessThan(0);
+    expect(parseFloat(right.style.getPropertyValue("--vem-de"))).toBeGreaterThan(0);
+    expect(container.querySelector("svg")).toHaveAttribute("overflow", "visible");
+    rerender(<PairMark a={a} size={200} />);
+    expect(container.querySelector(".momento-personagem")).toBeNull();
+  });
+
   it("abaixo de 32 px mostra só um personagem", () => {
     const { container } = render(<PairMark a={a} b={{ shape: "flor", color: "#FF2FD0" }} size={24} />);
     expect(container.querySelector('path[fill="#FF2FD0"]')).toBeNull();
```

- [ ] **Passo 2:** `npm test -- brand`. Esperado: o teste novo falha.
- [ ] **Passo 3: CSS e `PairMark`**

```diff
diff --git a/src/app/globals.css b/src/app/globals.css
index 8c47983..3095d65 100644
--- a/src/app/globals.css
+++ b/src/app/globals.css
@@ -157,8 +157,40 @@
 .confete {
   animation: confete-cair 600ms cubic-bezier(0.23, 1, 0.32, 1) both;
 }
+/* Entrada dos momentos a dois: o fundo aparece, cada personagem vem do seu lado e o texto sobe. */
+@keyframes personagem-chegar {
+  from { transform: translateX(var(--vem-de)) scale(0.95); }
+  to { transform: none; }
+}
+@keyframes texto-subir {
+  from { transform: translateY(8px); opacity: 0; }
+  to { transform: none; opacity: 1; }
+}
+.momento-fundo {
+  animation: aparecer 200ms cubic-bezier(0.23, 1, 0.32, 1) both;
+}
+.momento-personagem {
+  transform-box: fill-box;
+  transform-origin: center;
+  animation:
+    personagem-chegar 500ms cubic-bezier(0.23, 1, 0.32, 1) both,
+    aparecer 200ms ease-out both;
+}
+/* Mola de 500 ms com bounce 0.2, onde o navegador aceita linear(). */
+@supports (animation-timing-function: linear(0, 1)) {
+  .momento-personagem {
+    animation-timing-function:
+      linear(0, 0.042, 0.141, 0.267, 0.399, 0.526, 0.639, 0.735, 0.813, 0.875, 0.922, 0.957, 0.981, 0.997, 1.007, 1.012, 1.015, 1.015, 1.014, 1.012, 1),
+      ease-out;
+  }
+}
+.momento-texto {
+  animation: texto-subir 300ms cubic-bezier(0.23, 1, 0.32, 1) 80ms both;
+}
 @media (prefers-reduced-motion: reduce) {
-  .confete {
+  .confete,
+  .momento-personagem,
+  .momento-texto {
     animation: aparecer 200ms ease-out both;
   }
 }
```

```diff
diff --git a/src/components/brand/pair-mark.tsx b/src/components/brand/pair-mark.tsx
index cdd5467..fae3d4c 100644
--- a/src/components/brand/pair-mark.tsx
+++ b/src/components/brand/pair-mark.tsx
@@ -1,3 +1,4 @@
+import type { CSSProperties } from "react";
 import { PAIR_LAYOUT, type AvatarShape, type Expression } from "@/lib/avatar-shapes";
 import { Avatar, ShapePaths } from "./avatar";
 
@@ -12,6 +13,8 @@ type Props = {
   /** Expressão dos dois personagens. */
   expression?: Expression;
   className?: string;
+  /** Cada personagem chega do seu lado (só nos momentos a dois). */
+  entrance?: boolean;
 };
 
 const EMPTY_A: Character = { shape: "hexagono", color: "var(--primary)" };
@@ -19,7 +22,7 @@ const EMPTY_B: Character = { shape: "flor", color: "var(--neutro-200)" };
 const [, , vw, vh] = PAIR_LAYOUT.viewBox.split(" ").map(Number);
 
 /** Símbolo da dupla: os dois personagens, B por cima. */
-export function PairMark({ a = EMPTY_A, b = EMPTY_B, size = 64, expression, className }: Props) {
+export function PairMark({ a = EMPTY_A, b = EMPTY_B, size = 64, expression, className, entrance = false }: Props) {
   if (size < 32) return <Avatar shape={a.shape} color={a.color} size={size} expression={expression} className={className} />;
 
   return (
@@ -27,6 +30,8 @@ export function PairMark({ a = EMPTY_A, b = EMPTY_B, size = 64, expression, clas
       viewBox={PAIR_LAYOUT.viewBox}
       width={size}
       height={(size * vh) / vw}
+      // Sem isto o SVG corta os personagens enquanto eles ainda estão fora do lugar.
+      overflow={entrance ? "visible" : undefined}
       className={className}
       aria-hidden="true"
     >
@@ -34,9 +39,16 @@ export function PairMark({ a = EMPTY_A, b = EMPTY_B, size = 64, expression, clas
         { c: a, pos: PAIR_LAYOUT.a },
         { c: b, pos: PAIR_LAYOUT.b },
       ].map(({ c, pos }, i) => (
-        <svg key={i} x={pos.x} y={pos.y} width={500} height={500} viewBox="0 0 500 500">
-          <ShapePaths shape={c.shape} color={c.color} expression={expression} />
-        </svg>
+        <g
+          key={i}
+          className={entrance ? "momento-personagem" : undefined}
+          // 24 px na tela, convertidos para a unidade do viewBox: A vem da esquerda, B da direita.
+          style={entrance ? ({ "--vem-de": `${((i === 0 ? -24 : 24) * vw) / size}px` } as CSSProperties) : undefined}
+        >
+          <svg x={pos.x} y={pos.y} width={500} height={500} viewBox="0 0 500 500">
+            <ShapePaths shape={c.shape} color={c.color} expression={expression} />
+          </svg>
+        </g>
       ))}
     </svg>
   );
```

- [ ] **Passo 4: Usar nas duas telas**

```diff
diff --git a/src/components/match/match-celebration.tsx b/src/components/match/match-celebration.tsx
index 4360201..a761d4c 100644
--- a/src/components/match/match-celebration.tsx
+++ b/src/components/match/match-celebration.tsx
@@ -43,16 +43,17 @@ export function MatchCelebration({
 }) {
   const copy = COPY[kind];
   return (
-    <div role="dialog" aria-modal="true" aria-labelledby="deu-match" className="fixed inset-0 z-50 overflow-y-auto">
+    <div role="dialog" aria-modal="true" aria-labelledby="deu-match" className="momento-fundo fixed inset-0 z-50 overflow-y-auto">
       <CoupleBackdrop a={me.color} b={partner.color} confetti>
         <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center gap-6 px-5 pt-[calc(env(safe-area-inset-top)+48px)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
           <PairMark
             size={200}
             expression="feliz"
+            entrance
             a={{ shape: me.shape, color: me.color ?? "var(--primary)" }}
             b={{ shape: partner.shape, color: partner.color ?? "var(--primary)" }}
           />
-          <div className="flex flex-col gap-2">
+          <div className="momento-texto flex flex-col gap-2">
             <h2 id="deu-match" className="text-display">
               Deu match!
             </h2>
@@ -62,7 +63,7 @@ export function MatchCelebration({
           </div>
           {imageUrl && (
             // eslint-disable-next-line @next/next/no-img-element
-            <img src={imageUrl} alt="" className="h-[210px] w-[140px] rounded-card object-cover shadow-lifted" />
+            <img src={imageUrl} alt="" className="momento-texto h-[210px] w-[140px] rounded-card object-cover shadow-lifted" />
           )}
           {more.length > 0 && (
             <section className="flex w-full flex-col gap-2 text-left">
```

```diff
diff --git a/src/components/space/pair-celebration.tsx b/src/components/space/pair-celebration.tsx
index fe966f2..e547006 100644
--- a/src/components/space/pair-celebration.tsx
+++ b/src/components/space/pair-celebration.tsx
@@ -24,21 +24,24 @@ export function PairCelebration({ spaceId, me, partner }: { spaceId: string; me:
   }
 
   return (
-    <div role="dialog" aria-modal="true" aria-labelledby="agora-a-dois" className="fixed inset-0 z-50 overflow-y-auto">
+    <div role="dialog" aria-modal="true" aria-labelledby="agora-a-dois" className="momento-fundo fixed inset-0 z-50 overflow-y-auto">
       <CoupleBackdrop a={me.color} b={partner.color} confetti>
         <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center gap-6 px-5 pt-[calc(env(safe-area-inset-top)+72px)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-center">
           <PairMark
             size={220}
             expression="feliz"
+            entrance
             a={{ shape: me.shape, color: me.color ?? "var(--primary)" }}
             b={{ shape: partner.shape, color: partner.color ?? "var(--primary)" }}
           />
-          <h2 id="agora-a-dois" className="text-display">
-            Agora é a dois
-          </h2>
-          <p className="text-body text-muted-foreground">
-            {partner.display_name} entrou. Tudo o que vocês salvarem aparece para os dois, cada um com sua cor.
-          </p>
+          <div className="momento-texto flex flex-col gap-6">
+            <h2 id="agora-a-dois" className="text-display">
+              Agora é a dois
+            </h2>
+            <p className="text-body text-muted-foreground">
+              {partner.display_name} entrou. Tudo o que vocês salvarem aparece para os dois, cada um com sua cor.
+            </p>
+          </div>
           <Button className="mt-auto w-full" onClick={start}>
             Começar
           </Button>
```

- [ ] **Passo 5:** `npm test -- brand celebration unseen-matches`. Esperado: passa.
- [ ] **Passo 6: Commit.** `feat(a-dois): personagens chegam cada um do seu lado`

### Tarefa 3: Verificação, registro e PR
- [ ] **Passo 1:** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`. Esperado: tudo passa.
- [ ] **Passo 2: No celular (iPhone, app instalado):**
  - arrastar devagar: o próximo item aparece atrás, menor;
  - soltar para os dois lados e tocar nos botões: o de trás cresce e nada volta pela lateral;
  - passar vários cards seguidos: sem piscar;
  - dar um match: os personagens se encontram e nenhum aparece cortado;
  - rever "Agora é a dois": apagar a chave `twodo:par-celebrado:<id do espaço>` do `localStorage` e abrir a Home;
  - ligar Ajustes > Acessibilidade > Movimento > Reduzir Movimento: só fades.
- [ ] **Passo 3: Em câmera lenta** (Chrome, DevTools > Animations, 10%): a mola passa pouco do ponto e assenta, sem tremer.
- [ ] **Passo 4:** registrar no `decisions.md` os valores da tabela, o card de trás com o próximo item e a correção do erro que pulava o card.
- [ ] **Passo 5:** commit `docs: decisões da 15` (sem `Co-Authored-By`) e `git push -u origin 15-animacoes-a-dois`.
- [ ] **Passo 6:** `gh pr create --base main --head 15-animacoes-a-dois --title "15: animações a dois"`, com resumo e testes, sem "Generated with Claude Code". Mandar o link. **Não fazer merge.**

**Se o código não bater com os trechos:** pare e avise; a `main` mudou depois de `7297ed2`. Os PRs 20 e 21, abertos em 2026-12-26, não mexem nesses arquivos, só no `decisions.md` em comum.
