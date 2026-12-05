import { Suspense } from "react";
import { guard } from "@/lib/redirect-if-needed";
import { safeNext } from "@/lib/routing";
import { LoginCard } from "./login-card";

async function Login({ searchParams }: PageProps<"/login">) {
  await guard("/login");
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);
  return <LoginCard next={next} error={params.erro === "1"} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense>
      <Login {...props} />
    </Suspense>
  );
}
