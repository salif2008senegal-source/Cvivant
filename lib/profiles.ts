// Lecture des profils côté serveur.
import "server-only";
import { cache } from "react";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { slugSchema, toPublicProfile, type ProfileRow, type PublicProfile } from "@/lib/schemas";

/**
 * Lit un profil par son adresse et le transforme en version publique
 * (sans lien secret, sans contacts masqués).
 * Retourne null si la page n'existe pas ou si ses données sont invalides.
 * `cache` évite de requêter deux fois pendant la même requête (page + métadonnées).
 */
export const getPublicProfile = cache(async (slug: string): Promise<PublicProfile | null> => {
  // Adresse invalide ou réservée : inutile d'interroger la base.
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success || parsed.data !== slug) return null;

  // La ligne contient le hash du lien secret : il reste côté serveur,
  // toPublicProfile() ne le recopie pas dans le résultat.
  const { data, error } = await getSupabaseAdmin()
    .from("profiles")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  // Vraie erreur (réseau...) : on lève pour ne pas mettre une fausse 404 en cache.
  if (error) {
    throw new Error(`Lecture du profil impossible : ${error.message}`);
  }
  if (!data) return null;

  return toPublicProfile(data as ProfileRow);
});