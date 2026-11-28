import { NextResponse } from "next/server";
import { slugSchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getClientIp, isRateLimited } from "@/lib/security";

// Disponibilité d'une adresse : GET /api/slug?slug=awa-diop
export const dynamic = "force-dynamic";

type SlugAnswer = { available: boolean; message: string; suggestions: string[] };

function answer(body: SlugAnswer, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  if (isRateLimited(`slug:${getClientIp(request)}`, 60, 60_000)) {
    return answer(
      { available: false, message: "Trop de vérifications d'un coup. Attends quelques secondes.", suggestions: [] },
      429,
    );
  }

  const raw = new URL(request.url).searchParams.get("slug") ?? "";
  const parsed = slugSchema.safeParse(raw);
  if (!parsed.success) {
    return answer({
      available: false,
      message: parsed.error.issues[0]?.message ?? "Cette adresse n'est pas valide.",
      suggestions: [],
    });
  }

  const slug = parsed.data;

  try {
    // On vérifie l'adresse demandée et 3 variantes en une seule requête.
    const base = slug.slice(0, 36).replace(/-+$/, "");
    const candidates = [slug, `${base}-2`, `${base}-3`, `${base}-4`];

    const { data, error } = await getSupabaseAdmin().from("profiles").select("slug").in("slug", candidates);
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as { slug: string }[];
    const taken = new Set(rows.map((row) => row.slug));

    if (!taken.has(slug)) {
      return answer({ available: true, message: "Cette adresse est disponible.", suggestions: [] });
    }

    const suggestions = candidates
      .slice(1)
      .filter((candidate) => !taken.has(candidate) && slugSchema.safeParse(candidate).success)
      .slice(0, 3);

    return answer({ available: false, message: "Cette adresse est déjà prise.", suggestions });
  } catch (error) {
    console.error("[api/slug]", error);
    return answer(
      { available: false, message: "Impossible de vérifier l'adresse pour le moment.", suggestions: [] },
      500,
    );
  }
}