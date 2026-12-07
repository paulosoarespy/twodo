import { signInWithGoogle } from "@/actions/auth";
import { Wordmark } from "@/components/brand/wordmark";
import { Button } from "@/components/ui/button";

export function LoginCard({ next, error = false }: { next: string; error?: boolean }) {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      {/* Símbolo oficial: as cores da marca ficam no SVG, não em componente. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/simbolo.svg" alt="" width={120} height={69} />
      <h1>
        <Wordmark className="h-10 w-auto text-foreground" />
      </h1>
      <p className="text-center text-muted-foreground">
        O que vocês dois querem viver, num lugar só.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível entrar. Tente de novo.
        </p>
      )}
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" size="lg">
          Entrar com Google
        </Button>
      </form>
    </main>
  );
}
