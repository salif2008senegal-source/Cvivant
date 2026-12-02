import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getDiscipline } from "@/lib/disciplines";
import { profileDataSchema, toTheme, updateProfileSchema } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import {
  apiError,
  getClientIp,
  hashToken,
  isPlausibleToken,
  isRateLimited,
  readJson,
  zodIssues,
} from "@/lib/security";

// Lecture (GET) et modification (PUT) d'une page grâce à son lien secret.
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ token: string }> };

const INVALID_LINK = "Ce lien de modification n'est pas valide.";

export async function GET(request: Request, { params }: RouteContext) {
  const { token } = await params;
  if (!isPlausibleToken(token)) return apiError(INVALID_LINK, 404);
  if (isRateLimited(`edit:${getClientIp(request)}`, 30, 60_000)) {
    return apiError("Trop de requêtes. Réessaie dans un instant.", 429);
  }

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("profiles")
      .select("slug, discipline, theme, data, indexable")
      .eq("edit_token_hash", hashToken(token))
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return apiError(INVALID_LINK, 404);

    const row = data as {
      slug: string;
      discipline: string;
      theme: string;
      data: unknown;
      indexable: boolean;
    };

    const parsed = profileDataSchema.safeParse(row.data);
    if (!parsed.success) {
      return apiError("Les informations de cette page ne sont plus lisibles.", 422);
    }

    // Ici, tous les contacts sont renvoyés (y compris les masqués) : c'est le propriétaire qui édite.
    return NextResponse.json(
      {
        slug: row.slug,
        discipline: getDiscipline(row.discipline).id,
        theme: toTheme(row.theme),
        indexable: row.indexable,
        data: parsed.data,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[api/profiles GET]", error);
    return apiError("Impossible de charger ta page pour le moment.", 500);
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { token } = await params;
  if (!isPlausibleToken(token)) return apiError(INVALID_LINK, 404);
  if (isRateLimited(`edit:${getClientIp(request)}`, 30, 60_000)) {
    return apiError("Trop de requêtes. Réessaie dans un instant.", 429);
  }

  const body = await readJson(request, 200_000);
  if (!body.ok) {
    return apiError(
      body.status === 413 ? "Les informations envoyées sont trop volumineuses." : "Requête illisible.",
      body.status,
    );
  }

  const parsed = updateProfileSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Certaines informations sont à corriger.", issues: zodIssues(parsed.error) },
      { status: 400 },
    );
  }

  const { discipline, theme, data, company } = parsed.data;

  // Champ piège rempli = robot : réponse de succès sans rien modifier.
  if (company && company.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  try {
    const { data: updated, error } = await getSupabaseAdmin()
      .from("profiles")
      .update({ discipline, theme, data })
      .eq("edit_token_hash", hashToken(token))
      .select("slug")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!updated) return apiError(INVALID_LINK, 404);

    const slug = (updated as { slug: string }).slug;

    // La page publique est mise à jour tout de suite (sinon elle attendrait la fin du cache d'1 h).
    revalidatePath(`/${slug}`);

    return NextResponse.json({ ok: true, slug });
  } catch (error) {
    console.error("[api/profiles PUT]", error);
    return apiError("L'enregistrement a échoué. Réessaie dans un instant.", 500);
  }
}