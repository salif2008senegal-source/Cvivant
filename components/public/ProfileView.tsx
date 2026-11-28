import type { ReactNode } from "react";
import Link from "next/link";
import { getDiscipline, type ExperienceKind, type SectionId, type SkillGroup } from "@/lib/disciplines";
import {
  CONTACT_KIND_LABELS,
  LANGUAGE_LEVEL_LABELS,
  contactHref,
  type CertificationItem,
  type ContactKind,
  type EducationItem,
  type EngagementItem,
  type ExperienceItem,
  type Goal,
  type LanguageItem,
  type Period,
  type PublicContact,
  type PublicProfile,
} from "@/lib/schemas";
import { Reveal } from "@/components/public/Reveal";

/* ------------------------------------------------------------------ */
/* Utilitaires d'affichage                                            */
/* ------------------------------------------------------------------ */

const BLOB_RADIUS = "42% 58% 55% 45% / 48% 42% 58% 52%";
const AVATAR_GRADIENT =
  "linear-gradient(135deg, var(--brand), color-mix(in srgb, var(--brand) 55%, var(--accent)))";

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

function formatDatePart(value: string): string {
  const [year, month] = value.split("-");
  if (!month) return year;
  return `${MONTHS[Number(month) - 1] ?? ""} ${year}`.trim();
}

function formatPeriod(period: Period): string {
  const start = formatDatePart(period.start);
  if (period.ongoing) return `${start} – en cours`;
  const end = period.end === "" ? "" : formatDatePart(period.end);
  return end === "" || end === start ? start : `${start} – ${end}`;
}

/** Les plus récents d'abord. */
function byStartDesc<T extends { period: Period }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.period.start.localeCompare(a.period.start));
}

function getInitials(firstName: string, lastName: string): string {
  const first = Array.from(firstName.trim())[0] ?? "";
  const last = Array.from(lastName.trim())[0] ?? "";
  return `${first}${last}`.toUpperCase() || "?";
}

function contactLabel(contact: PublicContact): string {
  if (contact.kind === "linkedin" || contact.kind === "website") {
    return contact.value.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  }
  return contact.value;
}

/** Découpe un texte en lignes (une mission par ligne), sans puces ni lignes vides. */
function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*–]\s*/, "").trim())
    .filter((line) => line !== "");
}

/** Range les compétences dans les groupes de la discipline (les inconnues vont dans le premier). */
function groupSkills(
  skills: string[],
  groups: SkillGroup[],
): { id: string; label: string; items: string[] }[] {
  if (groups.length === 0) {
    return skills.length > 0 ? [{ id: "all", label: "Compétences", items: skills }] : [];
  }

  const lookup = new Map<string, number>();
  groups.forEach((group, index) => {
    group.items.forEach((item) => {
      const key = item.toLowerCase();
      if (!lookup.has(key)) lookup.set(key, index);
    });
  });

  const buckets: string[][] = groups.map(() => []);
  for (const skill of skills) {
    const index = lookup.get(skill.toLowerCase()) ?? 0;
    buckets[index].push(skill);
  }

  return groups
    .map((group, index) => ({ id: group.id, label: group.label, items: buckets[index] }))
    .filter((group) => group.items.length > 0);
}

/* ------------------------------------------------------------------ */
/* Icônes                                                             */
/* ------------------------------------------------------------------ */

type IconName = ContactKind | "download" | "pin";

const ICON_PATHS: Record<IconName, ReactNode> = {
  download: (
    <>
      <path d="M12 4v11" />
      <path d="m7.5 11 4.5 4.5 4.5-4.5" />
      <path d="M5 20h14" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.3" />
    </>
  ),
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7.5 8 5.5 8-5.5" />
    </>
  ),
  phone: (
    <path d="M6.5 4h3l1.5 4-2 1.3a11 11 0 0 0 5.7 5.7l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z" />
  ),
  whatsapp: (
    <>
      <path d="M4 20l1.2-4.2A8 8 0 1 1 8.3 19L4 20Z" />
      <path d="M9 9.5c.4 2.2 2.3 4.1 4.5 4.5" />
    </>
  ),
  linkedin: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M8 10.5V16" />
      <path d="M8 7.8v.01" />
      <path d="M12 16v-5.5" />
      <path d="M12 13a2.5 2.5 0 0 1 5 0v3" />
    </>
  ),
  website: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5Z" />
    </>
  ),
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Briques de page                                                    */
/* ------------------------------------------------------------------ */

function Avatar({
  photoUrl,
  fullName,
  initials,
}: {
  photoUrl: string | null;
  fullName: string;
  initials: string;
}) {
  return (
    <div className="relative h-40 w-40 sm:h-52 sm:w-52">
      <span
        aria-hidden="true"
        className="absolute inset-0 translate-x-3 translate-y-3 bg-accent-soft"
        style={{ borderRadius: BLOB_RADIUS }}
      />
      <div
        className="relative h-full w-full overflow-hidden border-4 border-surface shadow-soft"
        style={{ borderRadius: BLOB_RADIUS }}
      >
        {photoUrl ? (
          // Photo déjà redimensionnée (800 px, WebP) : pas besoin de next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={`Photo de ${fullName}`}
            width={416}
            height={416}
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            role="img"
            aria-label={`Initiales de ${fullName}`}
            className="grid h-full w-full place-items-center font-display text-5xl font-semibold text-on-brand sm:text-6xl"
            style={{ backgroundImage: AVATAR_GRADIENT }}
          >
            {initials}
          </div>
        )}
      </div>
    </div>
  );
}

function Section({
  id,
  number,
  title,
  tinted,
  children,
}: {
  id: string;
  number: number;
  title: string;
  tinted: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`py-16 sm:py-24 ${tinted ? "bg-paper-2" : ""}`}>
      <div className="container-page">
        <Reveal>
          <p className="eyebrow">{String(number).padStart(2, "0")}</p>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl">{title}</h2>
        </Reveal>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

/** Bandeau « en bref » : ce que la personne recherche, sa disponibilité et sa mobilité. */
function GoalStrip({ goal }: { goal: Goal }) {
  const cells: { label: string; content: ReactNode }[] = [];

  if (goal.types.length > 0 || goal.details !== "") {
    cells.push({
      label: "Je recherche",
      content: (
        <>
          {goal.types.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {goal.types.map((type, index) => (
                <li key={`${type}-${index}`}>
                  <span className="chip chip-accent">{type}</span>
                </li>
              ))}
            </ul>
          )}
          {goal.details !== "" && <p className={goal.types.length > 0 ? "mt-3" : ""}>{goal.details}</p>}
        </>
      ),
    });
  }
  if (goal.availability !== "") {
    cells.push({ label: "Disponibilité", content: <p>{goal.availability}</p> });
  }
  if (goal.mobility !== "") {
    cells.push({ label: "Mobilité", content: <p>{goal.mobility}</p> });
  }

  return (
    <Reveal className="card grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-6">
      {cells.map((cell) => (
        <div key={cell.label}>
          <p className="eyebrow">{cell.label}</p>
          <div className="mt-2 font-medium">{cell.content}</div>
        </div>
      ))}
    </Reveal>
  );
}

function EducationList({ items }: { items: EducationItem[] }) {
  return (
    <ol className="timeline">
      {byStartDesc(items).map((item, index) => (
        <Reveal as="li" key={item.id} delay={index * 80} className="timeline-item">
          <p className="text-sm font-semibold text-brand">{formatPeriod(item.period)}</p>
          <h3 className="mt-1 font-display text-2xl">{item.degree}</h3>
          <p className="mt-1 font-medium">{item.school}</p>
          {item.details && <p className="mt-3 max-w-2xl whitespace-pre-line text-muted">{item.details}</p>}
        </Reveal>
      ))}
    </ol>
  );
}

function ExperienceList({ items, kinds }: { items: ExperienceItem[]; kinds: ExperienceKind[] }) {
  return (
    <ol className="timeline">
      {byStartDesc(items).map((item, index) => {
        const kindLabel = kinds.find((kind) => kind.id === item.kind)?.label;
        const missions = splitLines(item.missions);
        return (
          <Reveal as="li" key={item.id} delay={index * 80} className="timeline-item">
            <p className="text-sm font-semibold text-brand">{formatPeriod(item.period)}</p>
            <h3 className="mt-1 font-display text-2xl">{item.role}</h3>
            <p className="mt-1 font-medium">{item.place}</p>
            {kindLabel && (
              <p className="mt-3">
                <span className="chip chip-accent">{kindLabel}</span>
              </p>
            )}

            {missions.length > 0 && (
              <ul className="mt-4 grid max-w-2xl gap-2">
                {missions.map((mission, missionIndex) => (
                  <li key={`${missionIndex}-${mission}`} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                    />
                    <span>{mission}</span>
                  </li>
                ))}
              </ul>
            )}

            {item.results && (
              <div className="mt-4 max-w-2xl rounded-2xl border border-line bg-accent-soft px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wider text-accent-ink">Résultats</p>
                <p className="mt-1 whitespace-pre-line">{item.results}</p>
              </div>
            )}

            {item.tools.length > 0 && (
              <ul aria-label="Outils utilisés" className="mt-4 flex flex-wrap gap-2">
                {item.tools.map((tool, toolIndex) => (
                  <li key={`${tool}-${toolIndex}`}>
                    <span className="chip">{tool}</span>
                  </li>
                ))}
              </ul>
            )}

            {item.learned && (
              <p className="mt-4 max-w-2xl text-muted">
                <span className="font-semibold text-ink">Ce que j’ai appris : </span>
                {item.learned}
              </p>
            )}

            {item.reference && (
              <p className="mt-3 text-sm text-muted">
                <span className="font-semibold text-ink">Référent : </span>
                {item.reference}
              </p>
            )}
          </Reveal>
        );
      })}
    </ol>
  );
}

function SkillsBlock({
  skills,
  languages,
  groups,
}: {
  skills: string[];
  languages: LanguageItem[];
  groups: SkillGroup[];
}) {
  const grouped = groupSkills(skills, groups);
  const both = grouped.length > 0 && languages.length > 0;

  return (
    <div className={both ? "grid gap-12 md:grid-cols-[1.6fr_1fr]" : "grid gap-12"}>
      {grouped.length > 0 && (
        <div className="grid gap-8">
          {grouped.map((group, groupIndex) => (
            <Reveal key={group.id} delay={groupIndex * 80}>
              <h3 className="font-display text-2xl">{group.label}</h3>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {group.items.map((skill, index) => (
                  <li key={`${skill}-${index}`}>
                    <span className={groupIndex % 2 === 1 ? "chip chip-accent" : "chip"}>{skill}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      )}
      {languages.length > 0 && (
        <Reveal delay={100}>
          <h3 className="font-display text-2xl">Langues</h3>
          <ul className="mt-5 grid gap-3">
            {languages.map((language) => (
              <li
                key={language.id}
                className="flex items-center justify-between gap-4 border-b border-line pb-3"
              >
                <span className="font-semibold">{language.name}</span>
                <span className="text-sm text-muted">{LANGUAGE_LEVEL_LABELS[language.level]}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}
    </div>
  );
}

function CertificationsList({ items }: { items: CertificationItem[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item, index) => {
        const meta = [item.issuer, item.year].filter((part) => part !== "").join(" · ");
        return (
          <Reveal as="li" key={item.id} delay={index * 80} className="card">
            <h3 className="font-display text-xl">{item.name}</h3>
            {meta && <p className="mt-1 text-sm text-muted">{meta}</p>}
          </Reveal>
        );
      })}
    </ul>
  );
}

function EngagementsList({ items }: { items: EngagementItem[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {items.map((item, index) => (
        <Reveal as="li" key={item.id} delay={index * 80} className="card">
          <h3 className="font-display text-xl">{item.organization}</h3>
          {item.role && <p className="mt-1 text-sm font-semibold text-accent-ink">{item.role}</p>}
          {item.description && <p className="mt-3 whitespace-pre-line text-muted">{item.description}</p>}
        </Reveal>
      ))}
    </ul>
  );
}

function InterestsList({ items }: { items: string[] }) {
  return (
    <Reveal>
      <ul className="flex flex-wrap gap-2.5">
        {items.map((interest, index) => (
          <li key={`${interest}-${index}`}>
            <span className={index % 4 === 1 ? "chip chip-accent" : "chip"}>{interest}</span>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

function ContactList({ contacts }: { contacts: PublicContact[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {contacts.map((contact, index) => {
        const href = contactHref(contact);
        const external =
          contact.kind === "whatsapp" || contact.kind === "linkedin" || contact.kind === "website";
        const content = (
          <>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
              <Icon name={contact.kind} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm text-muted">{CONTACT_KIND_LABELS[contact.kind]}</span>
              <span className="block truncate font-semibold">{contactLabel(contact)}</span>
            </span>
          </>
        );
        return (
          <Reveal as="li" key={contact.kind} delay={index * 80}>
            {href ? (
              <a
                href={href}
                className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5"
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {content}
              </a>
            ) : (
              <div className="card flex items-center gap-4 p-4">{content}</div>
            )}
          </Reveal>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Page complète                                                      */
/* ------------------------------------------------------------------ */

type SectionDef = {
  key: SectionId;
  anchor: string;
  title: string;
  content: ReactNode;
};

// Libellés courts du menu (plusieurs sections peuvent partager « Plus »).
const NAV_LABELS: Partial<Record<SectionId, string>> = {
  experiences: "Parcours",
  education: "Formation",
  skills: "Compétences",
  certifications: "Plus",
  engagements: "Plus",
  interests: "Plus",
  contact: "Contact",
};

export function ProfileView({ profile }: { profile: PublicProfile }) {
  const { data } = profile;
  const { person, goal } = data;
  const discipline = getDiscipline(profile.discipline);
  const titles = discipline.sectionTitles;
  const fullName = `${person.firstName} ${person.lastName}`.trim();
  const initials = getInitials(person.firstName, person.lastName);
  const hasContacts = data.contacts.length > 0;
  const hasGoal =
    goal.types.length > 0 || goal.details !== "" || goal.availability !== "" || goal.mobility !== "";

  // Les sections vides sont masquées : la page reste belle même avec peu de contenu.
  // Un recruteur regarde d'abord les expériences, puis la formation.
  const sections: SectionDef[] = [];

  if (data.experiences.length > 0) {
    sections.push({
      key: "experiences",
      anchor: "experiences",
      title: titles.experiences,
      content: <ExperienceList items={data.experiences} kinds={discipline.experienceKinds} />,
    });
  }
  if (data.education.length > 0) {
    sections.push({
      key: "education",
      anchor: "formation",
      title: titles.education,
      content: <EducationList items={data.education} />,
    });
  }
  if (data.skills.length > 0 || data.languages.length > 0) {
    sections.push({
      key: "skills",
      anchor: "competences",
      title: titles.skills,
      content: (
        <SkillsBlock skills={data.skills} languages={data.languages} groups={discipline.skillGroups} />
      ),
    });
  }
  if (data.certifications.length > 0) {
    sections.push({
      key: "certifications",
      anchor: "certifications",
      title: titles.certifications,
      content: <CertificationsList items={data.certifications} />,
    });
  }
  if (data.engagements.length > 0) {
    sections.push({
      key: "engagements",
      anchor: "engagements",
      title: titles.engagements,
      content: <EngagementsList items={data.engagements} />,
    });
  }
  if (data.interests.length > 0) {
    sections.push({
      key: "interests",
      anchor: "interets",
      title: titles.interests,
      content: <InterestsList items={data.interests} />,
    });
  }
  if (hasContacts) {
    sections.push({
      key: "contact",
      anchor: "contact",
      title: titles.contact,
      content: <ContactList contacts={data.contacts} />,
    });
  }

  const navItems: { href: string; label: string }[] = [];
  if (hasGoal) {
    navItems.push({ href: "#recherche", label: "Recherche" });
  }
  for (const section of sections) {
    const label = NAV_LABELS[section.key];
    if (label && !navItems.some((item) => item.label === label)) {
      navItems.push({ href: `#${section.anchor}`, label });
    }
  }

  return (
    <div
      id="top"
      data-theme={profile.theme === "sombre" ? "dark" : "light"}
      className="flex min-h-screen flex-col bg-paper text-ink"
    >
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
        <nav
          aria-label="Navigation de la page"
          className="container-page flex items-center justify-between gap-4 py-3"
        >
          <a href="#top" className="shrink-0 font-display text-lg font-semibold">
            {person.firstName}
          </a>
          {navItems.length > 0 && (
            <ul className="flex min-w-0 items-center gap-1 overflow-x-auto text-sm font-medium [scrollbar-width:none]">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="block whitespace-nowrap rounded-full px-3 py-2 text-muted transition-colors hover:bg-brand-soft hover:text-ink"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </nav>
      </header>

      <main className="flex-1">
        {/* En-tête */}
        <section className="halo">
          <div className="container-page grid gap-10 pb-14 pt-12 sm:pb-20 sm:pt-20 md:grid-cols-[auto_1fr] md:items-center md:gap-14">
            <Reveal className="justify-self-start">
              <Avatar photoUrl={person.photoUrl} fullName={fullName} initials={initials} />
            </Reveal>
            <div>
              <Reveal delay={60}>
                <h1 className="break-words text-5xl leading-[1.02] sm:text-6xl lg:text-7xl">
                  <span className="highlight">{person.firstName}</span> {person.lastName}
                </h1>
              </Reveal>
              <Reveal delay={140}>
                <p className="mt-5 text-xl font-medium text-accent-ink sm:text-2xl">{person.headline}</p>
              </Reveal>
              {person.location && (
                <Reveal delay={180}>
                  <p className="mt-3 flex items-center gap-2 text-muted">
                    <Icon name="pin" />
                    <span>{person.location}</span>
                  </p>
                </Reveal>
              )}
              {person.tagline && (
                <Reveal delay={220}>
                  <p className="mt-4 max-w-xl text-lg text-muted">{person.tagline}</p>
                </Reveal>
              )}
              {data.keySkills.length > 0 && (
                <Reveal delay={260}>
                  <ul aria-label="Compétences clés" className="mt-5 flex flex-wrap gap-2">
                    {data.keySkills.map((skill, index) => (
                      <li key={`${skill}-${index}`}>
                        <span className="chip">{skill}</span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              )}
              {(data.cvPdfUrl || hasContacts) && (
                <Reveal delay={300}>
                  <div className="mt-8 flex flex-wrap gap-3">
                    {data.cvPdfUrl && (
                      <a
                        href={data.cvPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary"
                      >
                        <Icon name="download" />
                        Télécharger mon CV (PDF)
                      </a>
                    )}
                    {hasContacts && (
                      <a href="#contact" className="btn btn-ghost">
                        Me contacter
                      </a>
                    )}
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </section>

        {/* Ce que je recherche : la première chose que veut savoir un recruteur */}
        {hasGoal && (
          <section id="recherche" className="pb-14 sm:pb-20">
            <div className="container-page">
              <GoalStrip goal={goal} />
            </div>
          </section>
        )}

        {/* À propos */}
        {person.about && (
          <section id="a-propos" className="pb-16 sm:pb-24">
            <div className="container-page">
              <div className="max-w-3xl">
                <Reveal>
                  <p className="eyebrow">Qui je suis</p>
                  <p className="mt-4 whitespace-pre-line font-display text-2xl leading-snug sm:text-3xl">
                    {person.about}
                  </p>
                </Reveal>
              </div>
            </div>
          </section>
        )}

        {sections.map((section, index) => (
          <Section
            key={section.key}
            id={section.anchor}
            number={index + 1}
            title={section.title}
            tinted={index % 2 === 0}
          >
            {section.content}
          </Section>
        ))}
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        <p>
          Créée avec{" "}
          <Link
            href="/"
            className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4"
          >
            CVivant
          </Link>{" "}
          —{" "}
          <Link href="/creer" className="underline underline-offset-4 hover:text-ink">
            crée la tienne
          </Link>
        </p>
      </footer>
    </div>
  );
}