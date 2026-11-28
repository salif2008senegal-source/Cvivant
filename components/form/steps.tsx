"use client";

// Les 7 étapes du formulaire. Chaque étape reçoit les données, une fonction pour les modifier
// et les erreurs de validation (clés de la forme « experiences.0.place »).

import { useRef, useState, type ReactNode } from "react";
import {
  DISCIPLINE_LIST,
  type DisciplineConfig,
  type DisciplineId,
  type GuidedQuestion,
} from "@/lib/disciplines";
import {
  CONTACT_KINDS,
  CONTACT_KIND_LABELS,
  LANGUAGE_LEVELS,
  LANGUAGE_LEVEL_LABELS,
  MAX_PDF_BYTES,
  THEMES,
  THEME_LABELS,
  createEmptyCertification,
  createEmptyEducation,
  createEmptyEngagement,
  createEmptyExperience,
  createEmptyLanguage,
  isOwnStorageUrl,
  type CertificationItem,
  type ContactKind,
  type EducationItem,
  type EngagementItem,
  type ExperienceItem,
  type Goal,
  type LanguageItem,
  type LanguageLevel,
  type Person,
  type ProfileData,
  type Theme,
} from "@/lib/schemas";
import { ChipPicker, FieldShell, PeriodField, TextAreaField, TextField } from "@/components/form/fields";
import { PhotoCropper, uploadFile } from "@/components/form/PhotoCropper";

/* ------------------------------------------------------------------ */
/* Types et outils communs                                            */
/* ------------------------------------------------------------------ */

export type FormErrors = Record<string, string>;
export type DataUpdater = (update: (current: ProfileData) => ProfileData) => void;
export type SlugFeedback = {
  status: "checking" | "available" | "taken" | "invalid" | "error";
  message: string;
  suggestions: string[];
};

type StepProps = {
  data: ProfileData;
  setData: DataUpdater;
  discipline: DisciplineConfig;
  errors: FormErrors;
};

const MAX_SKILLS = 30;
const ANSWER_MAX: Record<GuidedQuestion["key"], number> = { missions: 900, results: 500, learned: 500 };

function replaceAt<T>(list: T[], index: number, next: T): T[] {
  return list.map((item, position) => (position === index ? next : item));
}

function removeAt<T>(list: T[], index: number): T[] {
  return list.filter((_, position) => position !== index);
}

function sameWord(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function StepIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header>
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      <p className="mt-3 max-w-xl text-muted">{children}</p>
    </header>
  );
}

function ItemCard({
  title,
  onRemove,
  children,
}: {
  title: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <li className="card grid gap-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-xl">{title}</h3>
        <button type="button" className="btn btn-ghost min-h-0 px-4 py-2 text-sm" onClick={onRemove}>
          Supprimer
        </button>
      </div>
      {children}
    </li>
  );
}

function AddButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="btn btn-ghost" onClick={onClick} disabled={disabled}>
      <span aria-hidden="true">+</span> {label}
    </button>
  );
}

function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-line px-5 py-6 text-center text-muted">{children}</p>
  );
}

function QuickAdd({
  label,
  words,
  onPick,
}: {
  label: string;
  words: string[];
  onPick: (word: string) => void;
}) {
  if (words.length === 0) return null;
  return (
    <div>
      <p className="mb-2 text-sm text-muted">{label}</p>
      <ul className="flex flex-wrap gap-2">
        {words.map((word) => (
          <li key={word}>
            <button type="button" className="chip" aria-pressed="false" onClick={() => onPick(word)}>
              + {word}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Étape 1 : Toi                                                      */
/* ------------------------------------------------------------------ */

export function PersonStep({
  data,
  setData,
  discipline,
  errors,
  disciplineId,
  onDisciplineChange,
}: StepProps & { disciplineId: DisciplineId; onDisciplineChange: (id: DisciplineId) => void }) {
  const { person } = data;

  function patch(changes: Partial<Person>) {
    setData((current) => ({ ...current, person: { ...current.person, ...changes } }));
  }

  const initials =
    `${Array.from(person.firstName.trim())[0] ?? ""}${Array.from(person.lastName.trim())[0] ?? ""}`.toUpperCase() ||
    "?";

  return (
    <div className="grid gap-6">
      <StepIntro title="Commençons par toi">
        Un recruteur décide en quelques secondes. Ton nom, ton titre et une photo suffisent pour faire bonne
        impression.
      </StepIntro>

      {DISCIPLINE_LIST.length > 1 && (
        <div role="group" aria-labelledby="discipline-label">
          <p id="discipline-label" className="field-label">
            Ton domaine
          </p>
          <ul className="flex flex-wrap gap-2">
            {DISCIPLINE_LIST.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="chip"
                  aria-pressed={item.id === disciplineId}
                  onClick={() => onDisciplineChange(item.id)}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
          <p className="field-hint">Cela adapte les exemples et les suggestions.</p>
        </div>
      )}

      <PhotoCropper
        value={person.photoUrl}
        initials={initials}
        onChange={(photoUrl) => patch({ photoUrl })}
        error={errors["person.photoUrl"]}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="person-first-name"
          label="Prénom"
          value={person.firstName}
          onChange={(firstName) => patch({ firstName })}
          maxLength={40}
          autoComplete="given-name"
          placeholder="Awa"
          error={errors["person.firstName"]}
        />
        <TextField
          id="person-last-name"
          label="Nom"
          value={person.lastName}
          onChange={(lastName) => patch({ lastName })}
          maxLength={40}
          autoComplete="family-name"
          placeholder="Diop"
          error={errors["person.lastName"]}
        />
      </div>

      <TextField
        id="person-headline"
        label="Ton titre"
        hint="C'est ce que le recruteur lit en premier : ton statut et ton domaine."
        value={person.headline}
        onChange={(headline) => patch({ headline })}
        maxLength={100}
        placeholder={discipline.headlinePlaceholder}
        error={errors["person.headline"]}
      />

      <TextField
        id="person-location"
        label="Ville"
        optional
        value={person.location}
        onChange={(location) => patch({ location })}
        maxLength={80}
        autoComplete="address-level2"
        placeholder={discipline.locationPlaceholder}
        error={errors["person.location"]}
      />

      <TextAreaField
        id="person-tagline"
        label="Ta phrase d'accroche"
        optional
        hint="Une phrase qui résume ce qui te rend différent(e)."
        value={person.tagline}
        onChange={(tagline) => patch({ tagline })}
        maxLength={160}
        rows={2}
        placeholder={discipline.taglinePlaceholder}
        error={errors["person.tagline"]}
      />

      <TextAreaField
        id="person-about"
        label="Qui es-tu en quelques lignes ?"
        optional
        hint="Deux ou trois phrases : ton parcours, ce qui te motive, ce que tu cherches."
        value={person.about}
        onChange={(about) => patch({ about })}
        maxLength={700}
        rows={5}
        placeholder={discipline.aboutPlaceholder}
        error={errors["person.about"]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Étape 2 : Ce que tu cherches                                       */
/* ------------------------------------------------------------------ */

export function GoalStep({ data, setData, discipline, errors }: StepProps) {
  const { goal } = data;

  function patch(changes: Partial<Goal>) {
    setData((current) => ({ ...current, goal: { ...current.goal, ...changes } }));
  }

  return (
    <div className="grid gap-6">
      <StepIntro title="Ce que tu cherches">
        C&apos;est la première question d&apos;un recruteur : que cherches-tu, et quand es-tu disponible ? Y répondre
        d&apos;emblée fait gagner du temps à tout le monde.
      </StepIntro>

      <ChipPicker
        id="goal-types"
        label="Que recherches-tu ?"
        optional
        suggestions={discipline.goal.options}
        values={goal.types}
        onChange={(types) => patch({ types })}
        max={4}
        allowCustom={false}
        error={errors["goal.types"]}
      />

      <TextAreaField
        id="goal-details"
        label="Précise ta recherche"
        optional
        hint="Durée, type de structure, missions qui t'intéressent..."
        value={goal.details}
        onChange={(details) => patch({ details })}
        maxLength={240}
        rows={3}
        placeholder={discipline.goal.detailsPlaceholder}
        error={errors["goal.details"]}
      />

      <TextField
        id="goal-availability"
        label="Ta disponibilité"
        optional
        value={goal.availability}
        onChange={(availability) => patch({ availability })}
        maxLength={80}
        placeholder={discipline.goal.availabilityPlaceholder}
        error={errors["goal.availability"]}
      />

      <TextField
        id="goal-mobility"
        label="Ta mobilité"
        optional
        hint="Zones géographiques, permis, télétravail..."
        value={goal.mobility}
        onChange={(mobility) => patch({ mobility })}
        maxLength={120}
        placeholder={discipline.goal.mobilityPlaceholder}
        error={errors["goal.mobility"]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Étape 3 : Formation                                                */
/* ------------------------------------------------------------------ */

export function EducationStep({ data, setData, discipline, errors }: StepProps) {
  const items = data.education;

  function update(index: number, changes: Partial<EducationItem>) {
    setData((current) => ({
      ...current,
      education: replaceAt(current.education, index, { ...current.education[index], ...changes }),
    }));
  }

  function add() {
    const item = createEmptyEducation();
    setData((current) => ({ ...current, education: [...current.education, item] }));
  }

  return (
    <div className="grid gap-6">
      <StepIntro title="Ta formation">
        Ajoute ton diplôme principal, et les formations qui comptent pour le poste que tu vises.
      </StepIntro>

      {items.length === 0 ? (
        <EmptyNote>Aucune formation pour l&apos;instant. Tu peux aussi passer cette étape.</EmptyNote>
      ) : (
        <ul className="grid gap-5">
          {items.map((item, index) => (
            <ItemCard
              key={item.id}
              title={`Formation ${index + 1}`}
              onRemove={() =>
                setData((current) => ({ ...current, education: removeAt(current.education, index) }))
              }
            >
              <TextField
                id={`edu-${item.id}-degree`}
                label="Diplôme ou formation"
                value={item.degree}
                onChange={(degree) => update(index, { degree })}
                maxLength={120}
                placeholder={discipline.educationPlaceholder.degree}
                error={errors[`education.${index}.degree`]}
              />
              <TextField
                id={`edu-${item.id}-school`}
                label="Établissement"
                value={item.school}
                onChange={(school) => update(index, { school })}
                maxLength={120}
                placeholder={discipline.educationPlaceholder.school}
                error={errors[`education.${index}.school`]}
              />
              <PeriodField
                id={`edu-${item.id}-period`}
                value={item.period}
                onChange={(period) => update(index, { period })}
                precision="year"
                ongoingLabel="Je suis toujours en formation"
                errors={{
                  start: errors[`education.${index}.period.start`],
                  end: errors[`education.${index}.period.end`],
                }}
              />
              <TextAreaField
                id={`edu-${item.id}-details`}
                label="Précisions"
                optional
                hint="Spécialité, mémoire, mention, matières clés..."
                value={item.details}
                onChange={(details) => update(index, { details })}
                maxLength={400}
                rows={3}
                placeholder={discipline.educationPlaceholder.details}
                error={errors[`education.${index}.details`]}
              />
            </ItemCard>
          ))}
        </ul>
      )}

      <div>
        <AddButton label="Ajouter une formation" onClick={add} disabled={items.length >= 8} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Étape 4 : Stages et expériences                                    */
/* ------------------------------------------------------------------ */

function questionPatch(key: GuidedQuestion["key"], value: string): Partial<ExperienceItem> {
  switch (key) {
    case "missions":
      return { missions: value };
    case "results":
      return { results: value };
    case "learned":
      return { learned: value };
  }
}

export function ExperiencesStep({ data, setData, discipline, errors }: StepProps) {
  const items = data.experiences;

  function update(index: number, changes: Partial<ExperienceItem>) {
    setData((current) => ({
      ...current,
      experiences: replaceAt(current.experiences, index, { ...current.experiences[index], ...changes }),
    }));
  }

  function add() {
    const item = createEmptyExperience(discipline.experienceKinds[0]?.id ?? "autre");
    setData((current) => ({ ...current, experiences: [...current.experiences, item] }));
  }

  return (
    <div className="grid gap-6">
      <StepIntro title="Tes stages et expériences">
        Les recruteurs lisent d&apos;abord tes expériences. Plus elles sont concrètes (missions, chiffres, outils),
        plus elles convainquent.
      </StepIntro>

      {items.length === 0 ? (
        <EmptyNote>Aucune expérience pour l&apos;instant. Un stage, un job ou du bénévolat comptent tous.</EmptyNote>
      ) : (
        <ul className="grid gap-5">
          {items.map((item, index) => {
            const kind =
              discipline.experienceKinds.find((candidate) => candidate.id === item.kind) ??
              discipline.experienceKinds[0];
            return (
              <ItemCard
                key={item.id}
                title={`Expérience ${index + 1}`}
                onRemove={() =>
                  setData((current) => ({ ...current, experiences: removeAt(current.experiences, index) }))
                }
              >
                <div role="group" aria-labelledby={`exp-${item.id}-kind`}>
                  <p id={`exp-${item.id}-kind`} className="field-label">
                    Type d&apos;expérience
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {discipline.experienceKinds.map((option) => (
                      <li key={option.id}>
                        <button
                          type="button"
                          className="chip"
                          aria-pressed={option.id === item.kind}
                          onClick={() => update(index, { kind: option.id })}
                        >
                          {option.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id={`exp-${item.id}-place`}
                    label="Lieu"
                    value={item.place}
                    onChange={(place) => update(index, { place })}
                    maxLength={120}
                    placeholder={kind?.placePlaceholder}
                    error={errors[`experiences.${index}.place`]}
                  />
                  <TextField
                    id={`exp-${item.id}-role`}
                    label="Poste ou rôle"
                    value={item.role}
                    onChange={(role) => update(index, { role })}
                    maxLength={120}
                    placeholder={kind?.rolePlaceholder}
                    error={errors[`experiences.${index}.role`]}
                  />
                </div>

                <PeriodField
                  id={`exp-${item.id}-period`}
                  value={item.period}
                  onChange={(period) => update(index, { period })}
                  precision="month"
                  ongoingLabel="C'est toujours en cours"
                  errors={{
                    start: errors[`experiences.${index}.period.start`],
                    end: errors[`experiences.${index}.period.end`],
                  }}
                />

                {kind?.questions.map((question) => (
                  <TextAreaField
                    key={question.key}
                    id={`exp-${item.id}-${question.key}`}
                    label={question.label}
                    optional
                    hint={question.hint}
                    value={item[question.key]}
                    onChange={(value) => update(index, questionPatch(question.key, value))}
                    maxLength={ANSWER_MAX[question.key]}
                    rows={question.key === "missions" ? 5 : 3}
                    placeholder={question.placeholder}
                    error={errors[`experiences.${index}.${question.key}`]}
                  />
                ))}

                <ChipPicker
                  id={`exp-${item.id}-tools`}
                  label="Outils et logiciels utilisés"
                  optional
                  suggestions={kind?.toolSuggestions ?? []}
                  values={item.tools}
                  onChange={(tools) => update(index, { tools })}
                  max={10}
                  customPlaceholder="Autre outil"
                  error={errors[`experiences.${index}.tools`]}
                />

                <TextField
                  id={`exp-${item.id}-reference`}
                  label="Qui peut te recommander ?"
                  optional
                  hint="Nom et fonction, sans coordonnées. Un référent rassure le recruteur."
                  value={item.reference}
                  onChange={(reference) => update(index, { reference })}
                  maxLength={120}
                  placeholder={discipline.referencePlaceholder}
                  error={errors[`experiences.${index}.reference`]}
                />
              </ItemCard>
            );
          })}
        </ul>
      )}

      <div>
        <AddButton label="Ajouter une expérience" onClick={add} disabled={items.length >= 12} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Étape 5 : Compétences et langues                                   */
/* ------------------------------------------------------------------ */

export function SkillsStep({ data, setData, discipline, errors }: StepProps) {
  const groups = discipline.skillGroups;
  const languages = data.languages;

  const isInGroups = (skill: string) =>
    groups.some((group) => group.items.some((item) => sameWord(item, skill)));
  const customSkills = data.skills.filter((skill) => !isInGroups(skill));
  const selectedFromGroups = data.skills.length - customSkills.length;

  function toggleSkill(skill: string) {
    setData((current) => {
      const selected = current.skills.some((value) => sameWord(value, skill));
      if (selected) {
        return {
          ...current,
          skills: current.skills.filter((value) => !sameWord(value, skill)),
          keySkills: current.keySkills.filter((value) => !sameWord(value, skill)),
        };
      }
      if (current.skills.length >= MAX_SKILLS) return current;
      return { ...current, skills: [...current.skills, skill] };
    });
  }

  function setCustomSkills(next: string[]) {
    setData((current) => {
      const skills = [...current.skills.filter(isInGroups), ...next];
      return {
        ...current,
        skills,
        keySkills: current.keySkills.filter((key) => skills.some((skill) => sameWord(skill, key))),
      };
    });
  }

  function updateLanguage(index: number, changes: Partial<LanguageItem>) {
    setData((current) => ({
      ...current,
      languages: replaceAt(current.languages, index, { ...current.languages[index], ...changes }),
    }));
  }

  function addLanguage(name: string) {
    const item: LanguageItem = { ...createEmptyLanguage(), name, level: name === "" ? "intermediaire" : "courant" };
    setData((current) => ({ ...current, languages: [...current.languages, item] }));
  }

  const availableLanguages = discipline.languageSuggestions.filter(
    (name) => !languages.some((language) => sameWord(language.name, name)),
  );

  return (
    <div className="grid gap-8">
      <StepIntro title="Tes compétences et tes langues">
        Choisis ce que tu sais faire vraiment : un recruteur cherche des mots précis. Évite de tout cocher.
      </StepIntro>

      <div className="grid gap-6">
        {groups.map((group) => (
          <div key={group.id} role="group" aria-labelledby={`skills-${group.id}`}>
            <p id={`skills-${group.id}`} className="field-label">
              {group.label}
            </p>
            <ul className="flex flex-wrap gap-2">
              {group.items.map((item) => {
                const selected = data.skills.some((skill) => sameWord(skill, item));
                return (
                  <li key={item}>
                    <button
                      type="button"
                      className="chip disabled:cursor-not-allowed disabled:opacity-50"
                      aria-pressed={selected}
                      disabled={!selected && data.skills.length >= MAX_SKILLS}
                      onClick={() => toggleSkill(item)}
                    >
                      {item}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <ChipPicker
          id="skills-custom"
          label="Ajoute les tiennes"
          optional
          suggestions={[]}
          values={customSkills}
          onChange={setCustomSkills}
          max={Math.max(customSkills.length, MAX_SKILLS - selectedFromGroups)}
          customPlaceholder="Une autre compétence"
          error={errors["skills"]}
        />
      </div>

      {data.skills.length > 0 && (
        <ChipPicker
          id="skills-key"
          label="Tes compétences clés"
          optional
          hint="Choisis-en jusqu'à 6 : elles apparaîtront tout en haut de ta page, sous ton nom."
          suggestions={data.skills}
          values={data.keySkills}
          onChange={(keySkills) => setData((current) => ({ ...current, keySkills }))}
          max={6}
          allowCustom={false}
          error={errors["keySkills"]}
        />
      )}

      <div className="grid gap-4">
        <h3 className="font-display text-2xl">Langues</h3>

        <QuickAdd label="Ajout rapide :" words={availableLanguages} onPick={addLanguage} />

        {languages.length > 0 && (
          <ul className="grid gap-4">
            {languages.map((item, index) => (
              <li key={item.id} className="card grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <TextField
                  id={`lang-${item.id}-name`}
                  label="Langue"
                  value={item.name}
                  onChange={(name) => updateLanguage(index, { name })}
                  maxLength={40}
                  error={errors[`languages.${index}.name`]}
                />
                <FieldShell id={`lang-${item.id}-level`} label="Niveau">
                  <select
                    id={`lang-${item.id}-level`}
                    className="field"
                    value={item.level}
                    onChange={(event) => updateLanguage(index, { level: event.target.value as LanguageLevel })}
                  >
                    {LANGUAGE_LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {LANGUAGE_LEVEL_LABELS[level]}
                      </option>
                    ))}
                  </select>
                </FieldShell>
                <button
                  type="button"
                  className="btn btn-ghost min-h-0 px-4 py-3 text-sm"
                  aria-label={`Supprimer la langue ${item.name || index + 1}`}
                  onClick={() =>
                    setData((current) => ({ ...current, languages: removeAt(current.languages, index) }))
                  }
                >
                  Supprimer
                </button>
              </li>
            ))}
          </ul>
        )}

        <div>
          <AddButton label="Ajouter une autre langue" onClick={() => addLanguage("")} disabled={languages.length >= 8} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Étape 6 : Plus                                                     */
/* ------------------------------------------------------------------ */

const CONTACT_PLACEHOLDERS: Record<ContactKind, string> = {
  email: "prenom.nom@exemple.com",
  phone: "+33 6 12 34 56 78",
  whatsapp: "+33 6 12 34 56 78",
  linkedin: "linkedin.com/in/ton-profil",
  website: "www.mon-site.com",
};

const CONTACT_INPUT: Record<ContactKind, { type: "text" | "email" | "tel" | "url"; inputMode: "text" | "email" | "tel" | "url" }> = {
  email: { type: "email", inputMode: "email" },
  phone: { type: "tel", inputMode: "tel" },
  whatsapp: { type: "tel", inputMode: "tel" },
  linkedin: { type: "text", inputMode: "url" },
  website: { type: "text", inputMode: "url" },
};

function PdfUpload({
  value,
  onChange,
  error,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const current = value && isOwnStorageUrl(value) ? value : null;

  async function handleFile(file: File) {
    setMessage(null);
    if (file.size > MAX_PDF_BYTES) {
      setMessage("Ce PDF dépasse 3 Mo.");
      return;
    }
    setBusy(true);
    try {
      onChange(await uploadFile("pdf", file));
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "L'envoi a échoué. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  const shown = error ?? message;

  return (
    <div>
      <p className="field-label">
        Ton CV en PDF
        <span className="ml-2 text-sm font-normal text-muted">facultatif</span>
      </p>
      <p className="field-hint mb-3 mt-0">Ta page proposera de le télécharger. PDF, 3 Mo maximum.</p>

      {current && (
        <p className="mb-3 flex flex-wrap items-center gap-3">
          <span className="chip chip-accent">CV ajouté</span>
          <a href={current} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            Voir le PDF
          </a>
          <button type="button" className="underline underline-offset-4" onClick={() => onChange(null)}>
            Retirer
          </button>
        </p>
      )}

      <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? "Envoi en cours…" : current ? "Remplacer le PDF" : "Choisir un PDF"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-label="Choisir ton CV en PDF"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void handleFile(file);
        }}
      />

      {shown && (
        <p role="alert" className="field-error">
          {shown}
        </p>
      )}
    </div>
  );
}

export function MoreStep({ data, setData, discipline, errors }: StepProps) {
  const { certifications, engagements } = data;

  function updateCertification(index: number, changes: Partial<CertificationItem>) {
    setData((current) => ({
      ...current,
      certifications: replaceAt(current.certifications, index, { ...current.certifications[index], ...changes }),
    }));
  }

  function addCertification(name: string) {
    const item: CertificationItem = { ...createEmptyCertification(), name };
    setData((current) => ({ ...current, certifications: [...current.certifications, item] }));
  }

  function updateEngagement(index: number, changes: Partial<EngagementItem>) {
    setData((current) => ({
      ...current,
      engagements: replaceAt(current.engagements, index, { ...current.engagements[index], ...changes }),
    }));
  }

  function addEngagement(organization: string) {
    const item: EngagementItem = { ...createEmptyEngagement(), organization };
    setData((current) => ({ ...current, engagements: [...current.engagements, item] }));
  }

  function setContactValue(kind: ContactKind, value: string) {
    setData((current) => {
      const index = current.contacts.findIndex((contact) => contact.kind === kind);
      if (value.trim() === "") {
        return { ...current, contacts: current.contacts.filter((contact) => contact.kind !== kind) };
      }
      if (index === -1) {
        return { ...current, contacts: [...current.contacts, { kind, value, visible: true }] };
      }
      return {
        ...current,
        contacts: replaceAt(current.contacts, index, { ...current.contacts[index], value }),
      };
    });
  }

  function setContactVisible(kind: ContactKind, visible: boolean) {
    setData((current) => ({
      ...current,
      contacts: current.contacts.map((contact) => (contact.kind === kind ? { ...contact, visible } : contact)),
    }));
  }

  const availableCertifications = discipline.certificationSuggestions.filter(
    (name) => !certifications.some((item) => sameWord(item.name, name)),
  );
  const availableEngagements = discipline.engagementSuggestions.filter(
    (name) => !engagements.some((item) => sameWord(item.organization, name)),
  );

  return (
    <div className="grid gap-10">
      <StepIntro title="Pour aller plus loin">
        Facultatif, mais c&apos;est souvent ce qui fait la différence : une certification, un engagement, une façon
        simple de te joindre.
      </StepIntro>

      {/* Certifications */}
      <section className="grid gap-4">
        <h3 className="font-display text-2xl">{discipline.sectionTitles.certifications}</h3>
        <QuickAdd label="Ajout rapide :" words={availableCertifications} onPick={addCertification} />
        {certifications.length > 0 && (
          <ul className="grid gap-4">
            {certifications.map((item, index) => (
              <ItemCard
                key={item.id}
                title={`Certification ${index + 1}`}
                onRemove={() =>
                  setData((current) => ({ ...current, certifications: removeAt(current.certifications, index) }))
                }
              >
                <TextField
                  id={`cert-${item.id}-name`}
                  label="Nom"
                  value={item.name}
                  onChange={(name) => updateCertification(index, { name })}
                  maxLength={120}
                  error={errors[`certifications.${index}.name`]}
                />
                <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
                  <TextField
                    id={`cert-${item.id}-issuer`}
                    label="Organisme"
                    optional
                    value={item.issuer}
                    onChange={(issuer) => updateCertification(index, { issuer })}
                    maxLength={120}
                    error={errors[`certifications.${index}.issuer`]}
                  />
                  <TextField
                    id={`cert-${item.id}-year`}
                    label="Année"
                    optional
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="2025"
                    value={item.year}
                    onChange={(year) => updateCertification(index, { year })}
                    error={errors[`certifications.${index}.year`]}
                  />
                </div>
              </ItemCard>
            ))}
          </ul>
        )}
        <div>
          <AddButton
            label="Ajouter une certification"
            onClick={() => addCertification("")}
            disabled={certifications.length >= 10}
          />
        </div>
      </section>

      {/* Engagements */}
      <section className="grid gap-4">
        <h3 className="font-display text-2xl">{discipline.sectionTitles.engagements}</h3>
        <QuickAdd label="Ajout rapide :" words={availableEngagements} onPick={addEngagement} />
        {engagements.length > 0 && (
          <ul className="grid gap-4">
            {engagements.map((item, index) => (
              <ItemCard
                key={item.id}
                title={`Engagement ${index + 1}`}
                onRemove={() =>
                  setData((current) => ({ ...current, engagements: removeAt(current.engagements, index) }))
                }
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id={`eng-${item.id}-org`}
                    label="Organisation"
                    value={item.organization}
                    onChange={(organization) => updateEngagement(index, { organization })}
                    maxLength={120}
                    error={errors[`engagements.${index}.organization`]}
                  />
                  <TextField
                    id={`eng-${item.id}-role`}
                    label="Ton rôle"
                    optional
                    value={item.role}
                    onChange={(role) => updateEngagement(index, { role })}
                    maxLength={120}
                    placeholder="Ex : Trésorière"
                    error={errors[`engagements.${index}.role`]}
                  />
                </div>
                <TextAreaField
                  id={`eng-${item.id}-description`}
                  label="Ce que tu y as fait"
                  optional
                  value={item.description}
                  onChange={(description) => updateEngagement(index, { description })}
                  maxLength={400}
                  rows={3}
                  error={errors[`engagements.${index}.description`]}
                />
              </ItemCard>
            ))}
          </ul>
        )}
        <div>
          <AddButton
            label="Ajouter un engagement"
            onClick={() => addEngagement("")}
            disabled={engagements.length >= 8}
          />
        </div>
      </section>

      {/* Centres d'intérêt */}
      <section>
        <ChipPicker
          id="interests"
          label={discipline.sectionTitles.interests}
          optional
          suggestions={discipline.interestSuggestions}
          values={data.interests}
          onChange={(interests) => setData((current) => ({ ...current, interests }))}
          max={12}
          error={errors["interests"]}
        />
      </section>

      {/* Contacts */}
      <section className="grid gap-4">
        <div>
          <h3 className="font-display text-2xl">Comment te joindre ?</h3>
          <p className="mt-2 text-muted">
            Un recruteur doit pouvoir te répondre en un clic. Tu choisis ce qui est visible sur ta page.
          </p>
        </div>
        <ul className="grid gap-5">
          {CONTACT_KINDS.map((kind) => {
            const index = data.contacts.findIndex((contact) => contact.kind === kind);
            const contact = index >= 0 ? data.contacts[index] : undefined;
            return (
              <li key={kind}>
                <TextField
                  id={`contact-${kind}`}
                  label={CONTACT_KIND_LABELS[kind]}
                  optional
                  type={CONTACT_INPUT[kind].type}
                  inputMode={CONTACT_INPUT[kind].inputMode}
                  placeholder={CONTACT_PLACEHOLDERS[kind]}
                  maxLength={200}
                  value={contact?.value ?? ""}
                  onChange={(value) => setContactValue(kind, value)}
                  error={errors[`contacts.${index}.value`]}
                />
                {contact && (
                  <label className="mt-2 flex cursor-pointer items-center gap-3 text-[0.95rem]">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-brand"
                      checked={contact.visible}
                      onChange={(event) => setContactVisible(kind, event.target.checked)}
                    />
                    Afficher sur ma page
                  </label>
                )}
              </li>
            );
          })}
        </ul>
        {errors["contacts"] && (
          <p role="alert" className="field-error">
            {errors["contacts"]}
          </p>
        )}
      </section>

      {/* CV PDF */}
      <section>
        <PdfUpload
          value={data.cvPdfUrl}
          onChange={(cvPdfUrl) => setData((current) => ({ ...current, cvPdfUrl }))}
          error={errors["cvPdfUrl"]}
        />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Étape 7 : Thème et adresse                                         */
/* ------------------------------------------------------------------ */

export function PublishStep({
  theme,
  onThemeChange,
  slug,
  onSlugChange,
  host,
  feedback,
  onPickSuggestion,
}: {
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  slug: string;
  onSlugChange: (value: string) => void;
  host: string;
  feedback: SlugFeedback;
  onPickSuggestion: (slug: string) => void;
}) {
  const problem =
    feedback.status === "invalid" || feedback.status === "taken" || feedback.status === "error"
      ? feedback.message
      : undefined;

  return (
    <div className="grid gap-8">
      <StepIntro title="Dernière étape : le style et l'adresse">
        Choisis l&apos;ambiance de ta page et l&apos;adresse que tu partageras sur WhatsApp, sur LinkedIn ou dans ton CV.
      </StepIntro>

      <div role="group" aria-labelledby="theme-label">
        <p id="theme-label" className="field-label">
          Thème
        </p>
        <ul className="grid gap-4 sm:grid-cols-2">
          {THEMES.map((option) => {
            const selected = option === theme;
            return (
              <li key={option}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onThemeChange(option)}
                  className={`w-full rounded-3xl border-2 p-1 text-left transition ${
                    selected ? "border-brand" : "border-line"
                  }`}
                >
                  <span
                    data-theme={option === "sombre" ? "dark" : "light"}
                    className="block rounded-[1.25rem] p-4"
                  >
                    <span className="block font-display text-xl">{THEME_LABELS[option]}</span>
                    <span className="mt-3 flex flex-wrap gap-2">
                      <span className="chip">Compétence</span>
                      <span className="chip chip-accent">Stage</span>
                    </span>
                    <span className="mt-3 block text-sm font-semibold text-brand">
                      {selected ? "✓ Choisi" : "Choisir ce thème"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <TextField
          id="slug"
          label="L'adresse de ta page"
          value={slug}
          onChange={onSlugChange}
          maxLength={40}
          autoComplete="off"
          placeholder="prenom-nom"
          hint={`Ton lien : ${host}/${slug || "prenom-nom"}`}
          error={problem}
        />
        <div aria-live="polite" className="mt-2 min-h-6 text-sm">
          {feedback.status === "checking" && <p className="text-muted">Vérification…</p>}
          {feedback.status === "available" && <p className="font-semibold text-brand">✓ {feedback.message}</p>}
        </div>
        {feedback.suggestions.length > 0 && (
          <div className="mt-2">
            <p className="text-sm text-muted">Essaie plutôt :</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {feedback.suggestions.map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    className="chip"
                    aria-pressed="false"
                    onClick={() => onPickSuggestion(suggestion)}
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="rounded-2xl bg-brand-soft px-5 py-4 text-[0.95rem]">
        Ta page sera accessible à tous ceux qui ont le lien, mais Google ne la référence pas. Tu recevras un lien secret
        pour la modifier quand tu veux : pas de compte, pas de mot de passe.
      </p>
    </div>
  );
}