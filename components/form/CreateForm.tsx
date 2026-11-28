"use client";

// Formulaire en 7 étapes, utilisé pour créer une page (CreateForm) et pour la modifier (EditForm).
// Création : brouillon automatique, vérification de l'adresse, publication.
// Modification : chargement grâce au lien secret, adresse figée, enregistrement.

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import { DEFAULT_DISCIPLINE, DISCIPLINES, isDisciplineId, type DisciplineId } from "@/lib/disciplines";
import { clearDraft, createEmptyDraft, loadDraft, saveDraft, type FormDraft } from "@/lib/draft";
import {
  emptyProfileData,
  profileDataSchema,
  slugSchema,
  slugify,
  toTheme,
  type ProfileData,
  type Theme,
} from "@/lib/schemas";
import { EditThemeStep } from "@/components/form/EditThemeStep";
import { LivePreview } from "@/components/form/LivePreview";
import { SuccessScreen, type CreateResult } from "@/components/form/SuccessScreen";
import {
  EducationStep,
  ExperiencesStep,
  GoalStep,
  MoreStep,
  PersonStep,
  PublishStep,
  SkillsStep,
  type DataUpdater,
  type FormErrors,
  type SlugFeedback,
} from "@/components/form/steps";

/* ------------------------------------------------------------------ */
/* Étapes                                                             */
/* ------------------------------------------------------------------ */

const STEPS = [
  { id: "toi", title: "Toi", editTitle: "Toi", optional: false },
  { id: "recherche", title: "Ce que tu cherches", editTitle: "Ce que tu cherches", optional: true },
  { id: "formation", title: "Formation", editTitle: "Formation", optional: true },
  { id: "experiences", title: "Stages et expériences", editTitle: "Expériences", optional: true },
  { id: "competences", title: "Compétences et langues", editTitle: "Compétences", optional: true },
  { id: "plus", title: "Plus", editTitle: "Plus", optional: true },
  { id: "publier", title: "Thème et adresse", editTitle: "Style", optional: false },
] as const;

type StepId = (typeof STEPS)[number]["id"];

/** Parties des données validées à chaque étape (première partie du chemin de l'erreur). */
const STEP_PATHS: Record<StepId, readonly string[]> = {
  toi: ["person"],
  recherche: ["goal"],
  formation: ["education"],
  experiences: ["experiences"],
  competences: ["skills", "keySkills", "languages"],
  plus: ["certifications", "engagements", "interests", "contacts", "cvPdfUrl"],
  publier: [],
};

type FormMode = { kind: "create" } | { kind: "edit"; token: string; slug: string };

type RemoteSlug = {
  slug: string;
  available: boolean;
  failed: boolean;
  message: string;
  suggestions: string[];
};

type ApiIssues = { path: string; message: string }[];

type CreateResponse = {
  slug?: string;
  editToken?: string;
  publicUrl?: string;
  editUrl?: string;
  error?: string;
  issues?: ApiIssues;
};

type SaveResponse = { ok?: boolean; error?: string; issues?: ApiIssues };

type EditResponse = { slug?: string; discipline?: string; theme?: string; data?: unknown; error?: string };

type EditState =
  | { status: "loading" }
  | { status: "ready"; slug: string; draft: FormDraft }
  | { status: "invalid" }
  | { status: "unreadable" }
  | { status: "error" };

/* ------------------------------------------------------------------ */
/* Utilitaires                                                        */
/* ------------------------------------------------------------------ */

const RESULT_KEY = "cvivant:result:v1";

// Le lien secret n'est affiché qu'une fois : on le garde dans l'onglet pour survivre à un rechargement.
function loadResult(): CreateResult | null {
  try {
    const text = window.sessionStorage.getItem(RESULT_KEY);
    if (!text) return null;
    const raw: unknown = JSON.parse(text);
    if (typeof raw !== "object" || raw === null) return null;
    const value = raw as Record<string, unknown>;
    if (
      typeof value.slug === "string" &&
      typeof value.editToken === "string" &&
      typeof value.publicUrl === "string" &&
      typeof value.editUrl === "string"
    ) {
      return {
        slug: value.slug,
        editToken: value.editToken,
        publicUrl: value.publicUrl,
        editUrl: value.editUrl,
      };
    }
  } catch {
    // Stockage indisponible : pas de résultat sauvegardé.
  }
  return null;
}

function saveResult(result: CreateResult): void {
  try {
    window.sessionStorage.setItem(RESULT_KEY, JSON.stringify(result));
  } catch {
    // Rien à faire.
  }
}

function clearResult(): void {
  try {
    window.sessionStorage.removeItem(RESULT_KEY);
  } catch {
    // Rien à faire.
  }
}

/** Valide les données avec le même schéma que le serveur ; filtre par étape si demandé. */
function collectErrors(data: ProfileData, stepId?: StepId): FormErrors {
  const result = profileDataSchema.safeParse(data);
  if (result.success) return {};

  const errors: FormErrors = {};
  for (const issue of result.error.issues) {
    const path = issue.path.map(String);
    if (stepId && !STEP_PATHS[stepId].includes(path[0])) continue;
    const key = path.join(".");
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

/** Index de la première étape qui contient une erreur, ou -1. */
function firstInvalidStep(errors: FormErrors): number {
  return STEPS.findIndex((candidate) =>
    Object.keys(errors).some((key) => STEP_PATHS[candidate.id].includes(key.split(".")[0])),
  );
}

function isStepEmpty(id: StepId, data: ProfileData): boolean {
  switch (id) {
    case "recherche":
      return (
        data.goal.types.length === 0 &&
        data.goal.details === "" &&
        data.goal.availability === "" &&
        data.goal.mobility === ""
      );
    case "formation":
      return data.education.length === 0;
    case "experiences":
      return data.experiences.length === 0;
    case "competences":
      return data.skills.length === 0 && data.languages.length === 0;
    case "plus":
      return (
        data.certifications.length === 0 &&
        data.engagements.length === 0 &&
        data.interests.length === 0 &&
        data.contacts.length === 0 &&
        data.cvPdfUrl === null
      );
    default:
      return false;
  }
}

/** Empreinte du contenu modifiable : sert à savoir s'il reste des modifications non enregistrées. */
function snapshotOf(draft: FormDraft): string {
  return JSON.stringify({ discipline: draft.discipline, theme: draft.theme, data: draft.data });
}

// Vrai seulement dans le navigateur, une fois la page affichée (évite les écarts serveur/navigateur
// puisque le brouillon est lu dans le stockage du navigateur).
const subscribe = () => () => {};
function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

function FormSkeleton() {
  return (
    <div className="container-page grid gap-6 py-8" aria-hidden="true">
      <div className="skeleton h-3 w-full" />
      <div className="skeleton h-12 w-2/3" />
      <div className="skeleton h-14 w-full" />
      <div className="skeleton h-14 w-full" />
      <div className="skeleton h-40 w-full" />
    </div>
  );
}

function EditMessage({
  title,
  action,
  children,
}: {
  title: string;
  action: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="container-page py-10">
      <div className="card mx-auto grid max-w-xl gap-4 text-center">
        <h1 className="text-3xl">{title}</h1>
        <p className="text-muted">{children}</p>
        <div className="flex flex-wrap justify-center gap-3">{action}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Création                                                           */
/* ------------------------------------------------------------------ */

export function CreateForm() {
  const isClient = useIsClient();
  return isClient ? <CreateFormLoader /> : <FormSkeleton />;
}

function CreateFormLoader() {
  const [initial] = useState(() => {
    const saved = loadDraft();
    return {
      draft: saved ?? createEmptyDraft(),
      resumed: saved !== null && JSON.stringify(saved.data) !== JSON.stringify(emptyProfileData()),
    };
  });

  return <FormInner mode={{ kind: "create" }} initialDraft={initial.draft} resumed={initial.resumed} />;
}

/* ------------------------------------------------------------------ */
/* Modification                                                       */
/* ------------------------------------------------------------------ */

export function EditForm({ token }: { token: string }) {
  const [state, setState] = useState<EditState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/profiles/${encodeURIComponent(token)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const body = (await response.json().catch(() => null)) as EditResponse | null;
        if (controller.signal.aborted) return;

        if (response.status === 404) {
          setState({ status: "invalid" });
          return;
        }
        if (response.status === 422) {
          setState({ status: "unreadable" });
          return;
        }
        if (!response.ok || !body || typeof body.slug !== "string") {
          setState({ status: "error" });
          return;
        }

        // Mêmes règles que sur le serveur : on ne garde que des données valides.
        const parsed = profileDataSchema.safeParse(body.data);
        if (!parsed.success) {
          setState({ status: "unreadable" });
          return;
        }

        setState({
          status: "ready",
          slug: body.slug,
          draft: {
            step: 0,
            discipline:
              typeof body.discipline === "string" && isDisciplineId(body.discipline)
                ? body.discipline
                : DEFAULT_DISCIPLINE,
            theme: typeof body.theme === "string" ? toTheme(body.theme) : "clair",
            slug: body.slug,
            slugTouched: true,
            data: parsed.data,
          },
        });
      } catch {
        if (controller.signal.aborted) return;
        setState({ status: "error" });
      }
    }

    void load();
    return () => controller.abort();
  }, [token, attempt]);

  switch (state.status) {
    case "loading":
      return <FormSkeleton />;

    case "ready":
      return (
        <FormInner
          mode={{ kind: "edit", token, slug: state.slug }}
          initialDraft={state.draft}
          resumed={false}
        />
      );

    case "invalid":
      return (
        <EditMessage
          title="Ce lien n'est pas valide"
          action={
            <Link href="/creer" className="btn btn-primary">
              Créer une nouvelle page
            </Link>
          }
        >
          Vérifie que tu as copié le lien en entier. Si tu l&apos;as perdu, il ne peut malheureusement pas être
          retrouvé : tu peux créer une nouvelle page.
        </EditMessage>
      );

    case "unreadable":
      return (
        <EditMessage
          title="Cette page ne peut pas être modifiée ici"
          action={
            <Link href="/" className="btn btn-ghost">
              Retour à l&apos;accueil
            </Link>
          }
        >
          Les informations de cette page ne sont plus lisibles par le formulaire. Tu peux créer une nouvelle page.
        </EditMessage>
      );

    case "error":
      return (
        <EditMessage
          title="Impossible de charger ta page"
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setState({ status: "loading" });
                setAttempt((value) => value + 1);
              }}
            >
              Réessayer
            </button>
          }
        >
          Vérifie ta connexion, puis réessaie dans un instant.
        </EditMessage>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Formulaire (création et modification)                              */
/* ------------------------------------------------------------------ */

type FormInnerProps = {
  mode: FormMode;
  initialDraft: FormDraft;
  resumed: boolean;
};

function FormInner({ mode, initialDraft, resumed }: FormInnerProps) {
  const isEdit = mode.kind === "edit";

  const [draft, setDraft] = useState<FormDraft>(initialDraft);
  const [result, setResult] = useState<CreateResult | null>(() =>
    mode.kind === "create" ? loadResult() : null,
  );
  const [showResume, setShowResume] = useState(resumed);
  const [showErrors, setShowErrors] = useState(false);
  const [errorTick, setErrorTick] = useState(0);
  const [remote, setRemote] = useState<RemoteSlug | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [company, setCompany] = useState(""); // champ piège anti-spam
  const [baseline, setBaseline] = useState(() => snapshotOf(initialDraft));
  const [saved, setSaved] = useState(false);

  const topRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDialogElement>(null);
  const previousStep = useRef(draft.step);

  const step = Math.min(draft.step, STEPS.length - 1);
  const stepId = STEPS[step].id;
  const discipline = DISCIPLINES[draft.discipline];
  const host = window.location.host;

  // Modification : y a-t-il des changements pas encore enregistrés ?
  const dirty = isEdit && snapshotOf(draft) !== baseline;
  const justSaved = isEdit && saved && !dirty;

  /* ---------------- Brouillon automatique (création seulement) ---------------- */

  useEffect(() => {
    if (isEdit || result) return undefined;
    const timer = window.setTimeout(() => saveDraft(draft), 400);
    return () => window.clearTimeout(timer);
  }, [draft, result, isEdit]);

  /* ---------------- Avertir avant de quitter avec des changements non enregistrés ---------------- */

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  /* ---------------- Focus au changement d'étape ---------------- */

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    stepRef.current?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  /* ---------------- Aller à la première erreur ---------------- */

  useEffect(() => {
    if (errorTick === 0) return;
    const frame = window.requestAnimationFrame(() => {
      const target =
        document.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        document.querySelector<HTMLElement>('[role="alert"]');
      target?.scrollIntoView({ block: "center" });
      target?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [errorTick]);

  /* ---------------- Vérification de l'adresse en direct (création seulement) ---------------- */

  const slugParsed = slugSchema.safeParse(draft.slug);
  const slugToCheck = !isEdit && stepId === "publier" && slugParsed.success ? slugParsed.data : null;

  useEffect(() => {
    if (!slugToCheck) return undefined;
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/slug?slug=${encodeURIComponent(slugToCheck)}`, {
          signal: controller.signal,
        });
        const body = (await response.json()) as {
          available?: boolean;
          message?: string;
          suggestions?: string[];
        };
        setRemote({
          slug: slugToCheck,
          available: response.ok && body.available === true,
          failed: !response.ok,
          message: body.message ?? "",
          suggestions: body.suggestions ?? [],
        });
      } catch {
        if (controller.signal.aborted) return;
        setRemote({
          slug: slugToCheck,
          available: false,
          failed: true,
          message: "Impossible de vérifier l'adresse pour le moment.",
          suggestions: [],
        });
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [slugToCheck]);

  function getSlugFeedback(): SlugFeedback {
    if (!slugParsed.success) {
      return {
        status: "invalid",
        message: slugParsed.error.issues[0]?.message ?? "Cette adresse n'est pas valide.",
        suggestions: [],
      };
    }
    if (!remote || remote.slug !== slugParsed.data) {
      return { status: "checking", message: "", suggestions: [] };
    }
    if (remote.failed) {
      return { status: "error", message: remote.message, suggestions: [] };
    }
    if (remote.available) {
      return { status: "available", message: "Cette adresse est disponible.", suggestions: [] };
    }
    return { status: "taken", message: remote.message, suggestions: remote.suggestions };
  }

  const feedback = getSlugFeedback();

  /* ---------------- Erreurs de l'étape en cours ---------------- */

  const errors = useMemo<FormErrors>(
    () => (showErrors ? collectErrors(draft.data, stepId) : {}),
    [showErrors, draft.data, stepId],
  );
  const hasErrors = Object.keys(errors).length > 0;

  /* ---------------- Actions ---------------- */

  const setData: DataUpdater = (update) =>
    setDraft((current) => ({ ...current, data: update(current.data) }));

  function goToStep(next: number) {
    setDraft((current) => {
      const target = Math.max(0, Math.min(next, STEPS.length - 1));
      let slug = current.slug;
      // Création : à l'arrivée sur la dernière étape, on propose une adresse prénom-nom.
      if (mode.kind === "create" && STEPS[target].id === "publier" && !current.slugTouched) {
        slug = slugify(`${current.data.person.firstName} ${current.data.person.lastName}`);
      }
      return { ...current, step: target, slug };
    });
    setShowErrors(false);
    setSubmitError(null);
  }

  function failValidation() {
    setShowErrors(true);
    setErrorTick((tick) => tick + 1);
  }

  function handleNext() {
    if (submitting) return;
    if (stepId === "publier") {
      void handlePublish();
      return;
    }
    if (Object.keys(collectErrors(draft.data, stepId)).length > 0) {
      failValidation();
      return;
    }
    goToStep(step + 1);
  }

  async function handlePublish() {
    setSubmitError(null);

    // 1) Toutes les étapes sont revérifiées : on revient à la première qui pose problème.
    const badStep = firstInvalidStep(collectErrors(draft.data));
    if (badStep !== -1) {
      goToStep(badStep);
      failValidation();
      return;
    }

    // 2) Adresse
    if (feedback.status === "invalid" || feedback.status === "taken") {
      setSubmitError(feedback.message);
      return;
    }
    if (feedback.status === "checking") {
      setSubmitError("On vérifie encore ton adresse, patiente un instant.");
      return;
    }

    // 3) Envoi
    setSubmitting(true);
    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: draft.slug,
          discipline: draft.discipline,
          theme: draft.theme,
          data: draft.data,
          company,
        }),
      });
      const body = (await response.json().catch(() => null)) as CreateResponse | null;

      if (response.status === 201 && body?.slug && body.editToken && body.publicUrl && body.editUrl) {
        const created: CreateResult = {
          slug: body.slug,
          editToken: body.editToken,
          publicUrl: body.publicUrl,
          editUrl: body.editUrl,
        };
        saveResult(created);
        clearDraft();
        setResult(created);
        return;
      }

      setSubmitError(
        body?.issues?.[0]?.message ?? body?.error ?? "La création a échoué. Réessaie dans un instant.",
      );
    } catch {
      setSubmitError("Pas de connexion : vérifie ton réseau et réessaie.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSave() {
    if (mode.kind !== "edit" || submitting) return;
    setSubmitError(null);
    setSaved(false);

    // Toutes les étapes sont revérifiées : on va à la première qui pose problème.
    const badStep = firstInvalidStep(collectErrors(draft.data));
    if (badStep !== -1) {
      goToStep(badStep);
      failValidation();
      return;
    }

    const sent = snapshotOf(draft);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/profiles/${encodeURIComponent(mode.token)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discipline: draft.discipline,
          theme: draft.theme,
          data: draft.data,
          company,
        }),
      });
      const body = (await response.json().catch(() => null)) as SaveResponse | null;

      if (response.ok && body?.ok) {
        setBaseline(sent);
        setSaved(true);
        return;
      }

      setSubmitError(
        body?.issues?.[0]?.message ?? body?.error ?? "L'enregistrement a échoué. Réessaie dans un instant.",
      );
    } catch {
      setSubmitError("Pas de connexion : vérifie ton réseau et réessaie.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode.kind === "edit") {
      void handleSave();
    } else {
      handleNext();
    }
  }

  function resetDraft() {
    clearDraft();
    setDraft(createEmptyDraft());
    setShowResume(false);
    setShowErrors(false);
    setSubmitError(null);
    setRemote(null);
  }

  function handleCreateAnother() {
    clearResult();
    setResult(null);
    resetDraft();
  }

  /* ---------------- Rendu ---------------- */

  if (result) {
    return (
      <div className="container-page py-8">
        <SuccessScreen result={result} onCreateAnother={handleCreateAnother} />
      </div>
    );
  }

  const stepProps = { data: draft.data, setData, discipline, errors };

  let content;
  switch (stepId) {
    case "toi":
      content = (
        <PersonStep
          {...stepProps}
          disciplineId={draft.discipline}
          onDisciplineChange={(id: DisciplineId) => setDraft((current) => ({ ...current, discipline: id }))}
        />
      );
      break;
    case "recherche":
      content = <GoalStep {...stepProps} />;
      break;
    case "formation":
      content = <EducationStep {...stepProps} />;
      break;
    case "experiences":
      content = <ExperiencesStep {...stepProps} />;
      break;
    case "competences":
      content = <SkillsStep {...stepProps} />;
      break;
    case "plus":
      content = <MoreStep {...stepProps} />;
      break;
    case "publier":
      content =
        mode.kind === "edit" ? (
          <EditThemeStep
            theme={draft.theme}
            onThemeChange={(theme: Theme) => setDraft((current) => ({ ...current, theme }))}
            slug={mode.slug}
            host={host}
          />
        ) : (
          <PublishStep
            theme={draft.theme}
            onThemeChange={(theme: Theme) => setDraft((current) => ({ ...current, theme }))}
            slug={draft.slug}
            onSlugChange={(value) =>
              setDraft((current) => ({
                ...current,
                slug: value.toLowerCase().replace(/\s+/g, "-"),
                slugTouched: true,
              }))
            }
            host={host}
            feedback={feedback}
            onPickSuggestion={(value) =>
              setDraft((current) => ({ ...current, slug: value, slugTouched: true }))
            }
          />
        );
      break;
  }

  const isLast = step === STEPS.length - 1;
  const nextLabel = isLast
    ? submitting
      ? "Publication en cours…"
      : "Publier ma page"
    : STEPS[step].optional && isStepEmpty(stepId, draft.data)
      ? "Passer cette étape"
      : "Continuer";

  return (
    <div className="container-page grid gap-10 pb-6 pt-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div>
        <div ref={topRef} className="mb-8">
          {mode.kind === "create" ? (
            <>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <p className="font-semibold">
                  Étape {step + 1} sur {STEPS.length}
                </p>
                <p className="text-muted">{STEPS[step].title}</p>
              </div>
              <div
                role="progressbar"
                aria-label="Progression du formulaire"
                aria-valuemin={1}
                aria-valuemax={STEPS.length}
                aria-valuenow={step + 1}
                className="mt-2 h-2 overflow-hidden rounded-full bg-brand-soft"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-500"
                  style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                />
              </div>
            </>
          ) : (
            <nav aria-label="Sections à modifier">
              <ol className="flex flex-wrap gap-2">
                {STEPS.map((item, index) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="chip"
                      aria-pressed={index === step}
                      aria-current={index === step ? "step" : undefined}
                      onClick={() => goToStep(index)}
                    >
                      {item.editTitle}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>

        {showResume && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-soft px-5 py-4">
            <p className="text-[0.95rem]">
              <strong>Bon retour !</strong> On a retrouvé ton brouillon, tu peux continuer là où tu t&apos;étais arrêté(e).
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-0 px-4 py-2 text-sm"
                onClick={() => setShowResume(false)}
              >
                Continuer
              </button>
              <button type="button" className="btn btn-ghost min-h-0 px-4 py-2 text-sm" onClick={resetDraft}>
                Repartir de zéro
              </button>
            </div>
          </div>
        )}

        <div role="status">
          {justSaved && mode.kind === "edit" && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-soft px-5 py-4">
              <p className="font-medium">✓ Modifications enregistrées : ta page est à jour.</p>
              <a
                href={`/${mode.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost min-h-0 px-4 py-2 text-sm"
              >
                Voir ma page
              </a>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="relative">
          {/* Champ piège : invisible pour les humains, rempli par les robots */}
          <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden">
            <label>
              Ne pas remplir ce champ
              <input
                type="text"
                name="company"
                tabIndex={-1}
                autoComplete="off"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
              />
            </label>
          </div>

          {hasErrors && (
            <p role="alert" className="mb-6 rounded-2xl bg-danger-soft px-5 py-3 font-medium text-danger">
              Il reste quelques points à corriger ci-dessous.
            </p>
          )}

          <div ref={stepRef} tabIndex={-1} className="outline-none">
            {content}
          </div>

          {submitError && (
            <p role="alert" className="mt-6 rounded-2xl bg-danger-soft px-5 py-3 font-medium text-danger">
              {submitError}
            </p>
          )}

          {/* Barre de navigation */}
          <div className="sticky bottom-0 z-30 -mx-5 mt-10 flex items-center gap-3 border-t border-line bg-paper/90 px-5 py-4 backdrop-blur">
            <button
              type="button"
              className="btn btn-ghost lg:hidden"
              onClick={() => previewRef.current?.showModal()}
            >
              Aperçu
            </button>

            {mode.kind === "create" ? (
              <>
                {step > 0 && (
                  <button type="button" className="btn btn-ghost" onClick={() => goToStep(step - 1)}>
                    Retour
                  </button>
                )}
                <button type="submit" className="btn btn-primary ml-auto" disabled={submitting}>
                  {nextLabel}
                </button>
              </>
            ) : (
              <>
                {dirty && <p className="hidden text-sm text-muted sm:block">Modifications non enregistrées</p>}
                <button type="submit" className="btn btn-primary ml-auto" disabled={submitting || !dirty}>
                  {submitting ? "Enregistrement…" : "Enregistrer"}
                </button>
              </>
            )}
          </div>
        </form>
      </div>

      {/* Aperçu en direct (ordinateur) */}
      <aside aria-label="Aperçu en direct" className="hidden lg:block">
        <div className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto rounded-[2rem]">
          <p className="eyebrow mb-3">Aperçu en direct</p>
          <LivePreview data={draft.data} theme={draft.theme} discipline={discipline} />
        </div>
      </aside>

      {/* Aperçu en direct (téléphone) */}
      <dialog
        ref={previewRef}
        aria-label="Aperçu de ta page"
        className="m-auto h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-hidden rounded-[2rem] bg-paper p-0 text-ink backdrop:bg-black/60"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <p className="eyebrow">Aperçu en direct</p>
            <button
              type="button"
              className="btn btn-ghost min-h-0 px-4 py-2 text-sm"
              onClick={() => previewRef.current?.close()}
            >
              Fermer
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <LivePreview data={draft.data} theme={draft.theme} discipline={discipline} />
          </div>
        </div>
      </dialog>
    </div>
  );
}