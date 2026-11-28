import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { MAX_PDF_BYTES, MAX_PHOTO_BYTES, STORAGE_BUCKET } from "@/lib/schemas";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { apiError, detectFile, getClientIp, isRateLimited, type FileKind } from "@/lib/security";

// Envoi d'une photo ou d'un CV PDF : POST multipart/form-data avec « kind » (photo ou pdf) et « file ».
export const dynamic = "force-dynamic";

const MAX_BYTES: Record<FileKind, number> = { photo: MAX_PHOTO_BYTES, pdf: MAX_PDF_BYTES };
const FOLDERS: Record<FileKind, string> = { photo: "photos", pdf: "pdf" };

export async function POST(request: Request) {
  if (isRateLimited(`upload:${getClientIp(request)}`, 10, 10 * 60_000)) {
    return apiError("Trop d'envois d'un coup. Réessaie dans quelques minutes.", 429);
  }

  // Refus rapide des envois manifestement trop gros, avant de les lire.
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_PDF_BYTES + 100 * 1024) {
    return apiError("Ce fichier est trop lourd.", 413);
  }

  try {
    const form = await request.formData();
    const kind = form.get("kind");
    const file = form.get("file");

    if (kind !== "photo" && kind !== "pdf") {
      return apiError("Type de fichier inconnu.", 400);
    }
    if (!(file instanceof File) || file.size === 0) {
      return apiError("Aucun fichier reçu.", 400);
    }
    if (file.size > MAX_BYTES[kind]) {
      return apiError(kind === "photo" ? "La photo dépasse 2 Mo." : "Le PDF dépasse 3 Mo.", 413);
    }

    // Le type est vérifié sur le contenu réel du fichier (pas sur son nom ni son type déclaré).
    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = detectFile(bytes);
    if (!detected || detected.kind !== kind) {
      return apiError(
        kind === "photo"
          ? "Ce fichier n'est pas une photo valide (JPEG, PNG ou WebP)."
          : "Ce fichier n'est pas un PDF valide.",
        415,
      );
    }

    // Nom aléatoire : jamais celui du fichier d'origine.
    const path = `${FOLDERS[kind]}/${randomUUID()}.${detected.extension}`;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, bytes, {
      contentType: detected.mime,
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  } catch (error) {
    console.error("[api/upload]", error);
    return apiError("L'envoi a échoué. Réessaie dans un instant.", 500);
  }
}