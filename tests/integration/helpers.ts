import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const admin = createClient<Database>(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export type TestUser = { id: string; client: SupabaseClient<Database> };

const run = randomBytes(4).toString("hex");
const created: string[] = [];

/** Cria um usuário de teste (`user_a`, `user_b`...) e devolve um client logado como ele. */
export async function createTestUser(name: string): Promise<TestUser> {
  const email = `${name}.${run}@example.test`;
  const password = randomBytes(16).toString("hex");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  created.push(data.user.id);

  const client = createClient<Database>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, client };
}

/** Apaga os usuários de teste e os espaços que eles criaram. */
export async function cleanup(): Promise<void> {
  if (created.length === 0) return;
  await admin.from("spaces").delete().in("created_by", created);
  for (const id of created) await admin.auth.admin.deleteUser(id);
  created.length = 0;
}
