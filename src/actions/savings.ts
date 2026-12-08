"use server";

import { fieldErrorsOf } from "@/lib/trip-rules";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";
import { getSessionState } from "@/lib/profile";
import { revalidateTrips } from "@/lib/revalidate";
import { contributionSchema } from "@/lib/savings";

export type ContributionFormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

const GENERIC = "Algo deu errado. Tente de novo.";

/** O autor (`author_id`) e o espaço vêm do banco (`auth.uid()` e trigger); o RLS confere. */
export async function addContribution(
  tripId: string,
  _prev: ContributionFormState,
  formData: FormData,
): Promise<ContributionFormState> {
  const parsed = contributionSchema(todayISO()).safeParse({
    amount: String(formData.get("amount") ?? ""),
    date: String(formData.get("date") ?? ""),
    note: String(formData.get("note") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };
  const [supabase, { space }] = await Promise.all([createClient(), getSessionState()]);
  if (!space) return { error: GENERIC };
  // O trigger troca o space_id pelo da viagem.
  const { error } = await supabase
    .from("trip_contributions")
    .insert({ trip_id: tripId, space_id: space.id, ...parsed.data });
  if (error) return { error: GENERIC };
  revalidateTrips();
  return { ok: true };
}

export async function deleteContribution(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("trip_contributions").delete().eq("id", id).select("id");
  if (error) return { error: GENERIC };
  if (!data?.length) return { error: "Só quem guardou pode apagar." };
  revalidateTrips();
  return {};
}
