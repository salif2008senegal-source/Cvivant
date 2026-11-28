// Aperçu en direct : version compacte de la page publique, mise à jour à chaque saisie.
// Il suit le thème choisi (clair ou sombre) grâce à data-theme.

import type { ReactNode } from "react";
import type { DisciplineConfig } from "@/lib/disciplines";
import {
  CONTACT_KIND_LABELS,
  LANGUAGE_LEVEL_LABELS,
  isOwnStorageUrl,
  type Period,
  type ProfileData,
  type Theme,
} from "@/lib/schemas";

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const AVATAR_GRADIENT =
  "linear-gradient(135deg, var(--brand), color-mix(in srgb, var(--brand) 55%, var(--accent)))";

function shortDate(value: string): string {
  const [year, month] = value.split("-");
  if (!month) return year;
  return `${MONTHS[Number(month) - 1] ?? ""} ${year}`.trim();
}

function periodLabel(period: Period): string {
  if (period.start === "") return "";
  const start = shortDate(period.start);
  if (period.ongoing) return `${start} – en cours`;
  if (period.end === "") return start;
  const end = shortDate(period.end);
  return end === start ? start : `${start} – ${end}`;
}

function firstLine(text: string): string {
  return (
    text
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*[-•*–]\s*/, "").trim())
      .find((line) => line !== "") ?? ""
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-5">
      <p className="eyebrow">{title}</p>
      <div className="mt-3 grid gap-3">{children}</div>
    </section>
  );
}

type LivePreviewProps = {
  data: ProfileData;
  theme: Theme;
  discipline: DisciplineConfig;
};

export function LivePreview({ data, theme, discipline }: LivePreviewProps) {
  const { person, goal } = data;
  const titles = discipline.sectionTitles;

  const fullName = `${person.firstName} ${person.lastName}`.trim();
  const initials =
    `${Array.from(person.firstName.trim())[0] ?? ""}${Array.from(person.lastName.trim())[0] ?? ""}`.toUpperCase() ||
    "?";
  const photoUrl = person.photoUrl && isOwnStorageUrl(person.photoUrl) ? person.photoUrl : null;

  const experiences = data.experiences
    .filter((item) => item.role !== "" || item.place !== "")
    .sort((a, b) => b.period.start.localeCompare(a.period.start));
  const education = data.education
    .filter((item) => item.degree !== "" || item.school !== "")
    .sort((a, b) => b.period.start.localeCompare(a.period.start));
  const languages = data.languages.filter((item) => item.name !== "");
  const certifications = data.certifications.filter((item) => item.name !== "");
  const engagements = data.engagements.filter((item) => item.organization !== "");
  const contacts = data.contacts.filter((item) => item.visible && item.value.trim() !== "");
  const hasGoal =
    goal.types.length > 0 || goal.details !== "" || goal.availability !== "" || goal.mobility !== "";

  const hasAnything =
    fullName !== "" ||
    person.headline !== "" ||
    photoUrl !== null ||
    hasGoal ||
    experiences.length > 0 ||
    education.length > 0 ||
    data.skills.length > 0 ||
    languages.length > 0 ||
    certifications.length > 0 ||
    engagements.length > 0 ||
    data.interests.length > 0 ||
    contacts.length > 0;

  return (
    <div
      data-theme={theme === "sombre" ? "dark" : "light"}
      className="overflow-hidden rounded-[2rem] border border-line bg-paper text-ink shadow-soft"
    >
      {/* En-tête */}
      <div className="halo px-5 pb-6 pt-8">
        <div className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-surface shadow-soft">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={fullName ? `Photo de ${fullName}` : "Ta photo"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="grid h-full w-full place-items-center font-display text-3xl font-semibold text-on-brand"
              style={{ backgroundImage: AVATAR_GRADIENT }}
              aria-hidden="true"
            >
              {initials}
            </div>
          )}
        </div>

        <p className="mt-4 break-words font-display text-3xl font-semibold leading-tight">
          {fullName !== "" ? (
            <>
              <span className="highlight">{person.firstName}</span> {person.lastName}
            </>
          ) : (
            <span className="text-muted">Ton prénom et ton nom</span>
          )}
        </p>
        <p className="mt-2 font-medium text-accent-ink">
          {person.headline !== "" ? person.headline : <span className="text-muted">Ton titre</span>}
        </p>
        {person.location && <p className="mt-1 text-sm text-muted">{person.location}</p>}
        {person.tagline && <p className="mt-3 text-muted">{person.tagline}</p>}

        {data.keySkills.length > 0 && (
          <ul aria-label="Compétences clés" className="mt-4 flex flex-wrap gap-2">
            {data.keySkills.map((skill) => (
              <li key={skill}>
                <span className="chip">{skill}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!hasAnything && (
        <p className="border-t border-line px-5 py-6 text-center text-sm text-muted">
          Ton aperçu se construit ici au fil de ta saisie.
        </p>
      )}

      {hasGoal && (
        <Block title="Je recherche">
          {goal.types.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {goal.types.map((type) => (
                <li key={type}>
                  <span className="chip chip-accent">{type}</span>
                </li>
              ))}
            </ul>
          )}
          {goal.details && <p className="text-sm">{goal.details}</p>}
          {goal.availability && <p className="text-sm text-muted">{goal.availability}</p>}
          {goal.mobility && <p className="text-sm text-muted">{goal.mobility}</p>}
        </Block>
      )}

      {person.about && (
        <Block title="Qui je suis">
          <p className="whitespace-pre-line text-[0.95rem]">{person.about}</p>
        </Block>
      )}

      {experiences.length > 0 && (
        <Block title={titles.experiences}>
          {experiences.map((item) => (
            <div key={item.id}>
              <p className="font-semibold leading-snug">
                {item.role !== "" ? item.role : "Poste"}
                {item.place !== "" && <span className="font-normal text-muted"> · {item.place}</span>}
              </p>
              {periodLabel(item.period) !== "" && (
                <p className="text-sm text-brand">{periodLabel(item.period)}</p>
              )}
              {firstLine(item.missions) !== "" && (
                <p className="mt-1 text-sm text-muted">{firstLine(item.missions)}</p>
              )}
            </div>
          ))}
        </Block>
      )}

      {education.length > 0 && (
        <Block title={titles.education}>
          {education.map((item) => (
            <div key={item.id}>
              <p className="font-semibold leading-snug">{item.degree !== "" ? item.degree : "Formation"}</p>
              <p className="text-sm text-muted">
                {[item.school, periodLabel(item.period)].filter((part) => part !== "").join(" · ")}
              </p>
            </div>
          ))}
        </Block>
      )}

      {(data.skills.length > 0 || languages.length > 0) && (
        <Block title={titles.skills}>
          {data.skills.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {data.skills.slice(0, 10).map((skill) => (
                <li key={skill}>
                  <span className="chip">{skill}</span>
                </li>
              ))}
              {data.skills.length > 10 && (
                <li>
                  <span className="chip chip-accent">+{data.skills.length - 10}</span>
                </li>
              )}
            </ul>
          )}
          {languages.length > 0 && (
            <p className="text-sm text-muted">
              {languages.map((item) => `${item.name} (${LANGUAGE_LEVEL_LABELS[item.level]})`).join(" · ")}
            </p>
          )}
        </Block>
      )}

      {certifications.length > 0 && (
        <Block title={titles.certifications}>
          {certifications.map((item) => (
            <p key={item.id} className="text-sm font-medium">
              {item.name}
            </p>
          ))}
        </Block>
      )}

      {engagements.length > 0 && (
        <Block title={titles.engagements}>
          {engagements.map((item) => (
            <p key={item.id} className="text-sm">
              <span className="font-medium">{item.organization}</span>
              {item.role !== "" && <span className="text-muted"> · {item.role}</span>}
            </p>
          ))}
        </Block>
      )}

      {data.interests.length > 0 && (
        <Block title={titles.interests}>
          <ul className="flex flex-wrap gap-2">
            {data.interests.map((interest) => (
              <li key={interest}>
                <span className="chip">{interest}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {(contacts.length > 0 || data.cvPdfUrl) && (
        <Block title={titles.contact}>
          {contacts.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {contacts.map((item) => (
                <li key={item.kind}>
                  <span className="chip">{CONTACT_KIND_LABELS[item.kind]}</span>
                </li>
              ))}
            </ul>
          )}
          {data.cvPdfUrl && <p className="text-sm font-medium text-brand">CV en PDF disponible</p>}
        </Block>
      )}
    </div>
  );
}