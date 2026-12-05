import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <div className="flex gap-2" aria-hidden="true">
        <span className="size-5 rounded-full bg-primary" />
        <span className="size-5 rounded-full bg-[#FF97D2]" />
      </div>
      <h1 className="text-4xl font-semibold tracking-tight">TwoDo</h1>
      <Button>Começar</Button>
    </main>
  );
}
