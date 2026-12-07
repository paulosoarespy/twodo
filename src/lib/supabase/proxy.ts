import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/env";
import { timed } from "@/lib/timing";
import type { Database } from "@/types/database";

/** Renova a sessão do Supabase a cada requisição e devolve os cookies atualizados. */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Não colocar código entre a criação do client e getClaims().
  // getClaims renova o token quando expira e valida o JWT localmente (ES256), sem ida ao Auth.
  await timed("proxy getClaims", () => supabase.auth.getClaims());

  return response;
}
