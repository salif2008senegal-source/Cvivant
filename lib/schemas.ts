// Schémas de validation (zod), types et petits utilitaires partagés
// entre le navigateur (formulaire) et le serveur (API, pages publiques).

import { z } from "zod";
import { DISCIPLINE_IDS, getDiscipline, type DisciplineId } from "@/lib/disciplines";

/* ------------------------------------------------------------------ */
/* Constantes                                                         */
/* ------------------------------------------------------------------ */

export const STORAGE_BUCKET = "cvivant-files";
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 Mo
export const MAX_PDF_BYTES = 3 * 1024 * 1024; // 3 Mo

export const THEMES = ["clair", "sombre"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_LABELS: Record<Theme, string> = {
  clair: "Clair et frais",
  sombre: "Sombre et élégant",
};

export const LANGUAGE_LEVELS = ["debutant", "intermediaire", "courant", "natif"] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];
export const LANGUAGE_LEVEL_LABELS: Record<LanguageLevel, string> = {
  debutant: "Débutant",
  intermediaire: "Intermédiaire",
  courant: "Courant",
  natif: "Langue maternelle",
};

export const CONTACT_KINDS = ["email", "phone", "whatsapp", "linkedin", "website"] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];
export const CONTACT_KIND_LABELS: Record<ContactKind, string> = {
  email: "Email",
  phone: "Téléphone",
  whatsapp: "WhatsApp",
  linkedin: "LinkedIn",
  website: "Site web",
};

/** Adresses interdites : elles entreraient en conflit avec les routes du site. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "creer",
  "modifier",
  "api",
  "admin",
  "_next",
  "static",
  "public",
  "assets",
  "images",
  "icon",
  "apple-icon",
  "favicon",
  "manifest",
  "robots",
  "sitemap",
  "opengraph-image",
  "twitter-image",
  "login",
  "connexion",
  "inscription",
  "app",
  "dashboard",
  "cvivant",
  "www",
  "mail",
  "contact",
  "aide",
  "help",
  "support",
  "a-propos",
  "about",
  "cgu",
  "mentions-legales",
  "confidentialite",
  "privacy",
  "terms",
  "merci",
  "new",
  "nouveau",
  "null",
  "undefined",
  "exemple",
  "demo",
  "404",
  "500",
]);

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_REGEX = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]{2,}$/;
const PHONE_REGEX = /^\+?[\d\s().-]{8,25}$/;
const DATE_PART_REGEX = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

/* ------------------------------------------------------------------ */
/* Utilitaires                                                        */
/* ------------------------------------------------------------------ */

/** Transforme un texte en adresse valide : « Awa Diop » devient « awa-diop ». */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** Identifiant unique pour les éléments de liste (avec secours hors contexte sécurisé). */
export function newId(): string {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/** Retourne une URL http(s) propre, ou null si le lien n'est pas valide. */
export function toHttpUrl(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === "" || /\s/.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Vrai seulement pour une URL de notre bucket Supabase (empêche les liens externes). */
export function isOwnStorageUrl(value: string): boolean {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || value.includes("..")) return false;
  return value.startsWith(`${base.replace(/\/+$/, "")}/storage/v1/object/public/${STORAGE_BUCKET}/`);
}

/** Retourne un message d'erreur si la valeur ne convient pas au type de contact. */
function contactError(kind: ContactKind, value: string): string | null {
  switch (kind) {
    case "email":
      return EMAIL_REGEX.test(value) ? null : "Cette adresse email ne semble pas valide.";
    case "phone": {
      const digits = value.replace(/\D/g, "");
      return PHONE_REGEX.test(value) && digits.length >= 8 && digits.length <= 15
        ? null
        : "Ce numéro ne semble pas valide (8 à 15 chiffres).";
    }
    case "whatsapp": {
      const digits = value.replace(/\D/g, "");
      return PHONE_REGEX.test(value) && digits.length >= 8 && digits.length <= 15
        ? null
        : "Indique ton numéro avec l'indicatif du pays (+...).";
    }
    case "linkedin": {
      const url = toHttpUrl(value);
      if (!url) return "Colle le lien de ton profil LinkedIn.";
      const host = new URL(url).hostname.toLowerCase();
      return host === "linkedin.com" || host.endsWith(".linkedin.com")
        ? null
        : "Colle le lien de ton profil LinkedIn.";
    }
    case "website":
      return toHttpUrl(value) ? null : "Ce lien ne semble pas valide.";
  }
}

/** Lien cliquable d'un contact public (null si impossible à construire). */
export function contactHref(contact: PublicContact): string | null {
  switch (contact.kind) {
    case "email":
      return `mailto:${contact.value}`;
    case "phone":
      return `tel:${contact.value.replace(/[^\d+]/g, "")}`;
    case "whatsapp":
      return `https://wa.me/${contact.value.replace(/\D/g, "").replace(/^00/, "")}`;
    case "linkedin":
    case "website":
      return toHttpUrl(contact.value);
  }
}

/* ------------------------------------------------------------------ */
/* Briques de validation                                              */
/* ------------------------------------------------------------------ */

function requiredText(max: number, emptyMessage: string) {
  return z.string().trim().min(1, emptyMessage).max(max, `${max} caractères maximum.`);
}

function optionalText(max: number) {
  return z.string().trim().max(max, `${max} caractères maximum.`);
}

const idSchema = z.string().trim().min(1).max(40);

const listWordSchema = z.string().trim().min(1, "Ce champ ne peut pas être vide.").max(50, "50 caractères maximum.");

const storageUrlSchema = z
  .string()
  .trim()
  .max(500, "Lien de fichier trop long.")
  .refine(isOwnStorageUrl, "Ce fichier n'est pas valide.");

/** Adresse de la page : a-z, 0-9 et tirets, 3 à 40 caractères, hors mots réservés. */
export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "L'adresse doit faire au moins 3 caractères.")
  .max(40, "L'adresse doit faire 40 caractères au maximum.")
  .regex(
    SLUG_REGEX,
    "Utilise seulement des lettres minuscules, des chiffres et des tirets (pas de tiret au début, à la fin, ni doublé).",
  )
  .refine((value) => !RESERVED_SLUGS.has(value), "Cette adresse est réservée, choisis-en une autre.");

function periodKey(value: string, fallbackMonth: "01" | "12"): string {
  return value.length === 4 ? `${value}-${fallbackMonth}` : value;
}

/** Période : « 2024 » ou « 2024-07 », avec la case « en cours ». */
export const periodSchema = z
  .object({
    start: z.string().trim().regex(DATE_PART_REGEX, "Indique une date de début valide."),
    end: z
      .string()
      .trim()
      .refine((value) => value === "" || DATE_PART_REGEX.test(value), "Indique une date de fin valide."),
    ongoing: z.boolean(),
  })
  .superRefine((period, ctx) => {
    if (!period.ongoing && period.end === "") {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "Indique la date de fin, ou coche « en cours ».",
      });
      return;
    }
    if (!period.ongoing && period.end !== "" && periodKey(period.end, "12") < periodKey(period.start, "01")) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "La fin ne peut pas être avant le début.",
      });
    }
  });

/* ------------------------------------------------------------------ */
/* Contenu du profil (colonne `data`)                                 */
/* ------------------------------------------------------------------ */

export const personSchema = z.object({
  firstName: requiredText(40, "Ton prénom est obligatoire."),
  lastName: requiredText(40, "Ton nom est obligatoire."),
  headline: requiredText(100, "Ton titre est obligatoire (ex : « Étudiante en pharmacie, 5e année »)."),
  tagline: optionalText(160),
  about: optionalText(700),
  location: optionalText(80).default(""),
  photoUrl: storageUrlSchema.nullable(),
});

/** Ce que la personne recherche : stage, alternance, emploi... */
export const goalSchema = z.object({
  types: z
    .array(z.string().trim().min(1).max(40))
    .max(4, "4 choix maximum."),
  details: optionalText(240),
  availability: optionalText(80),
  mobility: optionalText(120),
});

export const educationItemSchema = z.object({
  id: idSchema,
  school: requiredText(120, "Indique le nom de ton établissement."),
  degree: requiredText(120, "Indique ton diplôme ou ta formation."),
  period: periodSchema,
  details: optionalText(400),
});

export const experienceItemSchema = z.object({
  id: idSchema,
  kind: z.string().trim().min(1).max(40),
  place: requiredText(120, "Indique le lieu de cette expérience."),
  role: requiredText(120, "Indique ton poste ou ton rôle."),
  period: periodSchema,
  // Une mission par ligne
  missions: optionalText(900).default(""),
  // Résultats ou chiffres
  results: optionalText(500).default(""),
  tools: z
    .array(listWordSchema)
    .max(10, "10 outils maximum par expérience.")
    .default(() => []),
  learned: optionalText(500).default(""),
  // Personne qui peut recommander (sans coordonnées)
  reference: optionalText(120).default(""),
});

export const languageItemSchema = z.object({
  id: idSchema,
  name: requiredText(40, "Indique le nom de la langue."),
  level: z.enum(LANGUAGE_LEVELS),
});

export const certificationItemSchema = z.object({
  id: idSchema,
  name: requiredText(120, "Indique le nom de la certification."),
  issuer: optionalText(120),
  year: z.string().trim().regex(/^(\d{4})?$/, "Indique une année à 4 chiffres."),
});

export const engagementItemSchema = z.object({
  id: idSchema,
  organization: requiredText(120, "Indique le nom de l'organisation."),
  role: optionalText(120),
  description: optionalText(400),
});

export const contactSchema = z
  .object({
    kind: z.enum(CONTACT_KINDS),
    value: z.string().trim().min(1, "Indique la valeur de ce contact.").max(200, "200 caractères maximum."),
    visible: z.boolean(),
  })
  .superRefine((contact, ctx) => {
    const message = contactError(contact.kind, contact.value);
    if (message) {
      ctx.addIssue({ code: "custom", path: ["value"], message });
    }
  });

const contactsSchema = z
  .array(contactSchema)
  .max(5, "5 contacts maximum.")
  .refine((items) => new Set(items.map((item) => item.kind)).size === items.length, "Un seul contact par type.");

export const profileDataSchema = z.object({
  person: personSchema,
  goal: goalSchema.default(() => ({ types: [], details: "", availability: "", mobility: "" })),
  education: z.array(educationItemSchema).max(8, "8 formations maximum."),
  experiences: z.array(experienceItemSchema).max(12, "12 expériences maximum."),
  skills: z.array(listWordSchema).max(30, "30 compétences maximum."),
  // Compétences à mettre en avant en tête de page (sous-ensemble de `skills`)
  keySkills: z
    .array(listWordSchema)
    .max(6, "6 compétences clés maximum.")
    .default(() => []),
  languages: z.array(languageItemSchema).max(8, "8 langues maximum."),
  certifications: z.array(certificationItemSchema).max(10, "10 certifications maximum."),
  engagements: z.array(engagementItemSchema).max(8, "8 engagements maximum."),
  interests: z.array(listWordSchema).max(12, "12 centres d'intérêt maximum."),
  contacts: contactsSchema,
  cvPdfUrl: storageUrlSchema.nullable(),
});

/* ------------------------------------------------------------------ */
/* Corps des requêtes API                                             */
/* ------------------------------------------------------------------ */

export const createProfileSchema = z.object({
  slug: slugSchema,
  discipline: z.enum(DISCIPLINE_IDS),
  theme: z.enum(THEMES),
  data: profileDataSchema,
  // Champ piège anti-spam : caché dans le formulaire, un humain ne le remplit jamais.
  company: z.string().max(200).optional(),
});

// L'adresse ne change pas à la modification (pour ne pas casser les liens partagés).
export const updateProfileSchema = createProfileSchema.omit({ slug: true });

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

export type Period = z.infer<typeof periodSchema>;
export type Person = z.infer<typeof personSchema>;
export type Goal = z.infer<typeof goalSchema>;
export type EducationItem = z.infer<typeof educationItemSchema>;
export type ExperienceItem = z.infer<typeof experienceItemSchema>;
export type LanguageItem = z.infer<typeof languageItemSchema>;
export type CertificationItem = z.infer<typeof certificationItemSchema>;
export type EngagementItem = z.infer<typeof engagementItemSchema>;
export type Contact = z.infer<typeof contactSchema>;
export type ProfileData = z.infer<typeof profileDataSchema>;
export type CreateProfileInput = z.infer<typeof createProfileSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** Contact tel qu'il est montré aux visiteurs (sans le réglage de visibilité). */
export type PublicContact = { kind: ContactKind; value: string };
export type PublicProfileData = Omit<ProfileData, "contacts"> & { contacts: PublicContact[] };

/** Ligne brute de la table profiles (ne jamais l'envoyer au navigateur). */
export type ProfileRow = {
  id: string;
  slug: string;
  edit_token_hash: string;
  discipline: string;
  theme: string;
  data: unknown;
  indexable: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
};

/** Profil prêt à être affiché publiquement : aucun secret, aucun contact masqué. */
export type PublicProfile = {
  slug: string;
  discipline: DisciplineId;
  theme: Theme;
  data: PublicProfileData;
  indexable: boolean;
  updatedAt: string;
};

/* ------------------------------------------------------------------ */
/* Conversions et valeurs de départ                                   */
/* ------------------------------------------------------------------ */

export function toTheme(value: string): Theme {
  return (THEMES as readonly string[]).includes(value) ? (value as Theme) : "clair";
}

/** Retire les contacts masqués : à appeler avant tout affichage public. */
export function toPublicData(data: ProfileData): PublicProfileData {
  return {
    ...data,
    contacts: data.contacts
      .filter((contact) => contact.visible)
      .map(({ kind, value }) => ({ kind, value })),
  };
}

/** Transforme une ligne de la base en profil public, ou null si les données sont invalides. */
export function toPublicProfile(row: ProfileRow): PublicProfile | null {
  const parsed = profileDataSchema.safeParse(row.data);
  if (!parsed.success) return null;
  return {
    slug: row.slug,
    discipline: getDiscipline(row.discipline).id,
    theme: toTheme(row.theme),
    data: toPublicData(parsed.data),
    indexable: row.indexable,
    updatedAt: row.updated_at,
  };
}

export function createEmptyPeriod(): Period {
  return { start: "", end: "", ongoing: false };
}

export function createEmptyGoal(): Goal {
  return { types: [], details: "", availability: "", mobility: "" };
}

export function createEmptyEducation(): EducationItem {
  return { id: newId(), school: "", degree: "", period: createEmptyPeriod(), details: "" };
}

export function createEmptyExperience(kind: string): ExperienceItem {
  return {
    id: newId(),
    kind,
    place: "",
    role: "",
    period: createEmptyPeriod(),
    missions: "",
    results: "",
    tools: [],
    learned: "",
    reference: "",
  };
}

export function createEmptyLanguage(): LanguageItem {
  return { id: newId(), name: "", level: "intermediaire" };
}

export function createEmptyCertification(): CertificationItem {
  return { id: newId(), name: "", issuer: "", year: "" };
}

export function createEmptyEngagement(): EngagementItem {
  return { id: newId(), organization: "", role: "", description: "" };
}

export function emptyProfileData(): ProfileData {
  return {
    person: {
      firstName: "",
      lastName: "",
      headline: "",
      tagline: "",
      about: "",
      location: "",
      photoUrl: null,
    },
    goal: createEmptyGoal(),
    education: [],
    experiences: [],
    skills: [],
    keySkills: [],
    languages: [],
    certifications: [],
    engagements: [],
    interests: [],
    contacts: [],
    cvPdfUrl: null,
  };
}