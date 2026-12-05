import { signInWithGoogle } from "@/actions/auth";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function LoginCard({ next, error = false }: { next: string; error?: boolean }) {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <Logo colors={[null, "#FF97D2"]} />
      <h1 className="text-4xl font-semibold tracking-tight">TwoDo</h1>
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
