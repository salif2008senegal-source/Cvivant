import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createProfileSchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  apiError,
  generateEditToken,
  getClientIp,
  getSiteOrigin,
  hashToken,
  isRateLimited,
  readJson,
  zodIssues,
} from "@/lib/security";

// Création d'une page : POST /api/profiles
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (isRateLimited(`create:${getClientIp(request)}`, 10, 60 * 60_000)) {
    return apiError("Tu as créé beaucoup de pages d'un coup. Réessaie dans une heure.", 429);
  }

  const body = await readJson(request, 200_000);
  if (!body.ok) {
    return apiError(
      body.status === 413 ? "Les informations envoyées sont trop volumineuses." : "Requête illisible.",
      body.status,
    );
  }

  const parsed = createProfileSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Certaines informations sont à corriger.", issues: zodIssues(parsed.error) },
      { status: 400 },
    );
  }

  const { slug, discipline, theme, data, company } = parsed.data;
  const origin = getSiteOrigin(request);
  const editToken = generateEditToken();
  const result = {
    slug,
    editToken,
    publicUrl: `${origin}/${slug}`,
    editUrl: `${origin}/modifier/${editToken}`,
  };

  // Champ piège rempli = robot : on fait semblant de réussir, sans rien enregistrer.
  if (company && company.trim() !== "") {
    return NextResponse.json(result, { status: 201 });
  }

  try {
    const { error } = await getSupabaseAdmin()
      .from("profiles")
      .insert({ slug, edit_token_hash: hashToken(editToken), discipline, theme, data });

    if (error) {
      // 23505 = adresse déjà utilisée (quelqu'un l'a prise entre-temps)
      if (error.code === "23505") {
        return apiError("Cette adresse est déjà prise, choisis-en une autre.", 409);
      }
      throw new Error(error.message);
    }

    // Efface une éventuelle ancienne version « page introuvable » mise en cache.
    revalidatePath(`/${slug}`);

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("[api/profiles POST]", error);
    return apiError("La création a échoué. Réessaie dans un instant.", 500);
  }
}