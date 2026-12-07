"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSessionState } from "@/lib/profile";
import { revalidateKind, revalidateTrips } from "@/lib/revalidate";
import { tripSchema } from "@/lib/trip-rules";
import { placeInputSchema } from "@/lib/place-input";
import type { PlaceResult } from "@/lib/places/types";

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
    savings_goal: field("savings_goal"),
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

/** Restaurante sugerido no destino: vira item "quero ir" (ou reaproveita o que já está na lista) e fica ligado à viagem. */
export async function addSuggestedRestaurant(tripId: string, input: PlaceResult): Promise<{ error?: string }> {
  const parsed = placeInputSchema.safeParse(input);
  if (!parsed.success) return { error: "Não foi possível adicionar esse lugar." };
  const place = parsed.data;
  const [supabase, { space }] = await Promise.all([createClient(), getSessionState()]);
  if (!space) return { error: GENERIC };

  let itemId: string;
  const { data, error } = await supabase
    .from("items")
    .insert({
      space_id: space.id,
      kind: "restaurant",
      status: "want",
      source: place.source,
      external_id: place.external_id,
      title: place.title,
      image_url: place.image_url,
      metadata: place.metadata,
    })
    .select("id")
    .single();
  if (error?.code === "23505") {
    const { data: existing } = await supabase
      .from("items")
      .select("id")
      .eq("kind", "restaurant")
      .eq("source", place.source)
      .eq("external_id", place.external_id)
      .maybeSingle();
    if (!existing) return { error: GENERIC };
    itemId = existing.id;
  } else if (error || !data) {
    return { error: GENERIC };
  } else {
    itemId = data.id;
  }

  const { error: linkError } = await supabase
    .from("trip_items")
    .insert({ trip_id: tripId, item_id: itemId, space_id: space.id });
  if (linkError && linkError.code !== "23505") return { error: linkErrorMessage(linkError) };
  revalidateLink();
  return {};
}

/** Hotel escolhido entre as sugestões: guarda nome e link na viagem; `null` limpa. */
export async function chooseLodging(tripId: string, place: PlaceResult | null): Promise<{ error?: string }> {
  // Argumento vem do cliente: o link vira href, então só aceita o formato validado (Google Maps em https).
  let name: string | null = null;
  let url: string | null = null;
  if (place) {
    const parsed = placeInputSchema.safeParse(place);
    if (!parsed.success) return { error: "Não foi possível escolher esse hotel." };
    name = parsed.data.title.trim().slice(0, 120) || null;
    url = parsed.data.metadata.maps_url?.slice(0, 500) ?? null;
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .update({ lodging_name: name, lodging_url: name ? url : null })
    .eq("id", tripId)
    .select("id");
  if (error || !data?.length) return { error: GENERIC };
  revalidateTrips();
  return {};
}
