import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchPlacePhoto, PHOTO_NAME_RE, PlacesUnavailableError } from "@/lib/places";

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name") ?? "";
  if (!PHOTO_NAME_RE.test(name)) {
    return NextResponse.json({ error: "Foto inválida." }, { status: 400 });
  }
  const supabase = await createClient();
  // getClaims valida o JWT localmente (ES256), sem ida ao servidor de Auth.
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return NextResponse.json({ error: "Entre para ver." }, { status: 401 });

  try {
    const upstream = await fetchPlacePhoto(name);
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Foto indisponível." }, { status: 502 });
    }
    return new NextResponse(upstream.body, {
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err) {
    if (err instanceof PlacesUnavailableError) {
      return NextResponse.json({ error: "Foto indisponível." }, { status: 503 });
    }
    throw err;
  }
}
