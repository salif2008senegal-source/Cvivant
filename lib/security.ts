// Utilitaires de sécurité pour les routes API (serveur uniquement).
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

/* ------------------------------------------------------------------ */
/* Lien secret de modification                                        */
/* ------------------------------------------------------------------ */

/** 32 octets aléatoires en base64url : 43 caractères impossibles à deviner. */
export function generateEditToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Seul ce hash est stocké en base : si la base fuitait, les liens secrets resteraient inutilisables. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Vérifie la forme du token avant toute requête en base. */
export function isPlausibleToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

/* ------------------------------------------------------------------ */
/* Fichiers envoyés : on vérifie le contenu réel, pas seulement le nom */
/* ------------------------------------------------------------------ */

export type FileKind = "photo" | "pdf";
export type DetectedFile = { kind: FileKind; mime: string; extension: string };

function hasSignature(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  return signature.every((value, index) => bytes[offset + index] === value);
}

/** Reconnaît WebP, JPEG, PNG et PDF d'après les premiers octets. Retourne null sinon. */
export function detectFile(bytes: Uint8Array): DetectedFile | null {
  if (bytes.length < 12) return null;

  // WebP : « RIFF » puis, à partir de l'octet 8, « WEBP »
  if (hasSignature(bytes, [0x52, 0x49, 0x46, 0x46]) && hasSignature(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return { kind: "photo", mime: "image/webp", extension: "webp" };
  }
  // JPEG
  if (hasSignature(bytes, [0xff, 0xd8, 0xff])) {
    return { kind: "photo", mime: "image/jpeg", extension: "jpg" };
  }
  // PNG
  if (hasSignature(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { kind: "photo", mime: "image/png", extension: "png" };
  }
  // PDF : « %PDF- »
  if (hasSignature(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return { kind: "pdf", mime: "application/pdf", extension: "pdf" };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Limitation du nombre de requêtes (anti-abus simple)                */
/* ------------------------------------------------------------------ */

// En mémoire : chaque instance du serveur a son propre compteur.
// Cela freine les abus simples, sans remplacer une vraie protection (pare-feu, etc.).
const buckets = new Map<string, { count: number; resetAt: number }>();

/** Retourne true si la clé a dépassé `limit` requêtes pendant `windowMs` millisecondes. */
export function isRateLimited(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();

  // Nettoyage des compteurs expirés pour ne pas grossir indéfiniment
  if (buckets.size > 5000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  current.count += 1;
  return current.count > limit;
}

export function getClientIp(request: Request): string {
  const netlify = request.headers.get("x-nf-client-connection-ip");
  if (netlify) return netlify;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

/* ------------------------------------------------------------------ */
/* Aides pour les routes                                              */
/* ------------------------------------------------------------------ */

/** Adresse publique du site : variable d'environnement, sinon adresse de la requête. */
export function getSiteOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Valeur invalide : on retombe sur l'adresse de la requête.
    }
  }
  return new URL(request.url).origin;
}

/** Lit le corps JSON d'une requête avec une taille maximale. */
export async function readJson(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413 }> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return { ok: false, status: 413 };

  const text = await request.text();
  if (text.length > maxBytes) return { ok: false, status: 413 };

  try {
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, status: 400 };
  }
}

export function apiError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** Met les erreurs de validation zod sous une forme simple pour le formulaire. */
export function zodIssues(error: {
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>;
}): { path: string; message: string }[] {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join("."),
    message: issue.message,
  }));
}