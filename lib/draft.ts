// Brouillon du formulaire sauvegardé dans le navigateur (localStorage).
// À importer uniquement depuis des composants client.

import { DEFAULT_DISCIPLINE, isDisciplineId, type DisciplineId } from "@/lib/disciplines";
import {
  createEmptyCertification,
  createEmptyEducation,
  createEmptyEngagement,
  createEmptyExperience,
  createEmptyLanguage,
  createEmptyPeriod,
  emptyProfileData,
  toTheme,
  type CertificationItem,
  type EducationItem,
  type EngagementItem,
  type ExperienceItem,
  type LanguageItem,
  type Period,
  type ProfileData,
  type Theme,
} from "@/lib/schemas";

// À changer si la forme des données évolue : les anciens brouillons sont alors ignorés.
export const DRAFT_KEY = "cvivant:draft:v2";

export type FormDraft = {
  step: number;
  discipline: DisciplineId;
  theme: Theme;
  slug: string;
  /** Vrai si la personne a modifié l'adresse elle-même (on ne la recalcule plus). */
  slugTouched: boolean;
  data: ProfileData;
};

export function createEmptyDraft(): FormDraft {
  return {
    step: 0,
    discipline: DEFAULT_DISCIPLINE,
    theme: "clair",
    slug: "",
    slugTouched: false,
    data: emptyProfileData(),
  };
}

/* ------------------------------------------------------------------ */
/* Lecture prudente : un brouillon abîmé ne doit jamais casser le formulaire */
/* ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function hydratePeriod(value: unknown): Period {
  return { ...createEmptyPeriod(), ...(isRecord(value) ? value : {}) } as Period;
}

function hydrateData(raw: unknown): ProfileData {
  const base = emptyProfileData();
  if (!isRecord(raw)) return base;

  const goal = isRecord(raw.goal) ? raw.goal : {};

  return {
    person: { ...base.person, ...(isRecord(raw.person) ? raw.person : {}) } as ProfileData["person"],
    goal: { ...base.goal, ...goal, types: asStrings(goal.types) } as ProfileData["goal"],
    education: asRecords(raw.education).map(
      (item) =>
        ({ ...createEmptyEducation(), ...item, period: hydratePeriod(item.period) }) as EducationItem,
    ),
    experiences: asRecords(raw.experiences).map(
      (item) =>
        ({
          ...createEmptyExperience(typeof item.kind === "string" ? item.kind : ""),
          ...item,
          period: hydratePeriod(item.period),
          tools: asStrings(item.tools),
        }) as ExperienceItem,
    ),
    skills: asStrings(raw.skills),
    keySkills: asStrings(raw.keySkills),
    languages: asRecords(raw.languages).map(
      (item) => ({ ...createEmptyLanguage(), ...item }) as LanguageItem,
    ),
    certifications: asRecords(raw.certifications).map(
      (item) => ({ ...createEmptyCertification(), ...item }) as CertificationItem,
    ),
    engagements: asRecords(raw.engagements).map(
      (item) => ({ ...createEmptyEngagement(), ...item }) as EngagementItem,
    ),
    interests: asStrings(raw.interests),
    contacts: asRecords(raw.contacts) as unknown as ProfileData["contacts"],
    cvPdfUrl: typeof raw.cvPdfUrl === "string" ? raw.cvPdfUrl : null,
  };
}

/** Lit le brouillon sauvegardé, ou retourne null s'il n'y en a pas (ou s'il est illisible). */
export function loadDraft(): FormDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const text = window.localStorage.getItem(DRAFT_KEY);
    if (!text) return null;

    const raw: unknown = JSON.parse(text);
    if (!isRecord(raw)) return null;

    const base = createEmptyDraft();
    return {
      step: typeof raw.step === "number" && Number.isInteger(raw.step) && raw.step >= 0 ? raw.step : 0,
      discipline:
        typeof raw.discipline === "string" && isDisciplineId(raw.discipline)
          ? raw.discipline
          : base.discipline,
      theme: typeof raw.theme === "string" ? toTheme(raw.theme) : base.theme,
      slug: typeof raw.slug === "string" ? raw.slug : "",
      slugTouched: raw.slugTouched === true,
      data: hydrateData(raw.data),
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: FormDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Stockage plein ou bloqué (navigation privée) : on continue sans brouillon.
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Rien à faire.
  }
}