import { NextResponse } from "next/server";
import { slugSchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { getClientIp, isRateLimited, readJson } from "@/lib/security";

// Compte une vue : POST /api/view avec { "slug": "prenom-nom" }.
// La réponse est toujours vide (204 si tout va bien).
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await readJson(request, 1_000);
  if (!body.ok) return new NextResponse(null, { status: body.status });

  const raw =
    typeof body.data === "object" && body.data !== null ? (body.data as { slug?: unknown }).slug : undefined;
  const parsed = slugSchema.safeParse(raw);
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const slug = parsed.data;

  // Anti-gonflage simple : 3 vues maximum par visiteur, par page et par heure.
  if (isRateLimited(`view:${getClientIp(request)}:${slug}`, 3, 60 * 60_000)) {
    return new NextResponse(null, { status: 204 });
  }

  try {
    // La fonction SQL ajoute 1 de façon atomique (créée dans supabase/schema.sql).
    const { error } = await getSupabaseAdmin().rpc("increment_view_count", { p_slug: slug });
    if (error) throw new Error(error.message);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("[api/view]", error);
    return new NextResponse(null, { status: 500 });
  }
}