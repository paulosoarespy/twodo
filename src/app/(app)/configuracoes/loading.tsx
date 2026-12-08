import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="flex flex-col gap-9 px-5 pt-[calc(env(safe-area-inset-top)+16px)]">
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-80 rounded-card" />
      <Skeleton className="h-40 rounded-card" />
    </main>
  );
}
