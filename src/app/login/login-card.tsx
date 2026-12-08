import { signInWithGoogle } from "@/actions/auth";
import { Avatar } from "@/components/brand/avatar";
import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";
import type { AvatarShape, Expression } from "@/lib/avatar-shapes";
import { PROFILE_COLORS } from "@/lib/theme";

// Os 6 personagens soltos no topo, cada um numa cor da paleta (antes de a pessoa escolher a dela).
const CAST: { shape: AvatarShape; color: string; expression: Expression; rotate: number; x: string; y: number; size: number }[] = [
  { shape: "hexagono", color: PROFILE_COLORS[0].hex, expression: "feliz", rotate: -8, x: "6%", y: 40, size: 72 },
  { shape: "flor", color: PROFILE_COLORS[1].hex, expression: "neutro", rotate: 6, x: "38%", y: 8, size: 84 },
  { shape: "circulo", color: PROFILE_COLORS[2].hex, expression: "calmo", rotate: 10, x: "72%", y: 36, size: 68 },
  { shape: "quadrado", color: PROFILE_COLORS[3].hex, expression: "surpreso", rotate: -4, x: "14%", y: 132, size: 64 },
  { shape: "triangulo", color: PROFILE_COLORS[4].hex, expression: "neutro", rotate: 8, x: "46%", y: 112, size: 70 },
  { shape: "gota", color: PROFILE_COLORS[6].hex, expression: "feliz", rotate: -6, x: "74%", y: 140, size: 62 },
];

export function LoginCard({ next, error = false }: { next: string; error?: boolean }) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <div aria-hidden="true" className="relative h-[220px]">
        {CAST.map((c) => (
          // posição e giro fixos (Figma 89:2853)
          <span key={c.shape} className="absolute" style={{ left: c.x, top: c.y, rotate: `${c.rotate}deg` }}>
            <Avatar shape={c.shape} color={c.color} expression={c.expression} size={c.size} />
          </span>
        ))}
      </div>
      <div className="flex flex-col items-center gap-3 text-center">
        <h1>
          <Wordmark className="h-10 w-auto text-foreground" />
        </h1>
        <p className="text-body text-muted-foreground">O que vocês dois querem viver, num lugar só.</p>
      </div>
      {error && (
        <p role="alert" className="text-center text-body text-destructive">
          Não foi possível entrar. Tente de novo.
        </p>
      )}
      <form action={signInWithGoogle} className="mt-auto flex flex-col items-center gap-3">
        <input type="hidden" name="next" value={next} />
        <Button type="submit" className="w-full bg-action-neutral text-white">
          Continuar com Google
        </Button>
        <p className="text-legenda text-muted-foreground">Ao continuar, você aceita os termos e a privacidade.</p>
      </form>
    </main>
  );
}
