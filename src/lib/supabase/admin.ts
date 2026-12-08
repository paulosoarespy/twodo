import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/** Client com a service role. Só no servidor, só para apagar conta e copiar fotos de quem sai. */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Variável de ambiente ausente: SUPABASE_SERVICE_ROLE_KEY");
  return createClient<Database>(getSupabaseEnv().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
