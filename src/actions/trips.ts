"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "@/lib/profile";
import { revalidateKind, revalidateTrips } from "@/lib/revalidate";
import { tripSchema } from "@/lib/trip-rules";

export type TripFormState = { error?: string; fieldErrors?: Record<string, string> };

const GENERIC = "Algo deu errado. Tente de novo.";

function linkErrorMessage(err: { code?: string; message: string }): string {
  if (err.code === "23505") return "Já está nessa viagem.";
  if (err.message.includes("item_not_in_space") || err.message.includes("invalid_trip_item"))
    return "Não dá para adicionar esse item.";
  return GENERIC;
}

function parseTrip(formData: FormData) {
  const field = (k: string) => String(formData.get(k) ?? "");
  const parsed = tripSchema.safeParse({
    destination: field("destination"),
    start_date: field("start_date"),
    end_date: field("end_date"),
    lodging_cost: field("lodging_cost"),
    notes: field("notes"),
  });
  if (parsed.success) return { data: parsed.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    fieldErrors[key === "lodging_cost" ? "lodging_cost" : key] ??= issue.message;
  }
  return { state: { error: parsed.error.issues[0].message, fieldErrors } satisfies TripFormState };
}

/** O autor (`created_by`) vem do `auth.uid()` no banco; o RLS confere. */
export async function createTrip(_prev: TripFormState, formData: FormData): Promise<TripFormState> {
  const parsed = parseTrip(formData);
  if (!parsed.data) return parsed.state;
  const { space } = await getSessionState();
  if (!space) redirect("/espaco");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .insert({ space_id: space.id, ...parsed.data })
    .select("id")
    .single();
  if (error) return { error: GENERIC };
  revalidateTrips();
  redirect(`/viagens/${data.id}`);
}

export async function updateTrip(tripId: string, _prev: TripFormState, formData: FormData): Promise<TripFormState> {
  const parsed = parseTrip(formData);
  if (!parsed.data) return parsed.state;
  const supabase = await createClient();
  const { data, error } = await supabase.from("trips").update(parsed.data).eq("id", tripId).select("id");
  if (error || !data?.length) return { error: GENERIC };
  revalidateTrips();
  redirect(`/viagens/${tripId}`);
}

export async function deleteTrip(tripId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("trips").delete().eq("id", tripId);
  if (error) return { error: GENERIC };
  revalidateTrips();
  redirect("/viagens");
}

/** Revalida a viagem e as frentes dos itens (mostram "Na viagem"). */
function revalidateLink(): void {
  revalidateTrips();
  revalidateKind("restaurant");
  revalidateKind("experience");
}

export async function linkItem(tripId: string, itemId: string): Promise<{ error?: string }> {
  const [supabase, { space }] = await Promise.all([createClient(), getSessionState()]);
  if (!space) return { error: GENERIC };
  // O banco troca o space_id pelo da viagem e recusa item de outro espaço ou de outro tipo.
  const { error } = await supabase.from("trip_items").insert({ trip_id: tripId, item_id: itemId, space_id: space.id });
  if (error) return { error: linkErrorMessage(error) };
  revalidateLink();
  return {};
}

export async function unlinkItem(tripId: string, itemId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("trip_items").delete().eq("trip_id", tripId).eq("item_id", itemId);
  if (error) return { error: GENERIC };
  revalidateLink();
  return {};
}
