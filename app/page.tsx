import Link from "next/link";
import { LivePreview } from "@/components/form/LivePreview";
import { Reveal } from "@/components/public/Reveal";
import { DISCIPLINES } from "@/lib/disciplines";
import type { ProfileData } from "@/lib/schemas";

// Page d'exemple fictive, intégrée au code : l'accueil ne dépend pas de la base de données.
const SAMPLE_DATA: ProfileData = {
  person: {
    firstName: "Awa",
    lastName: "Diop",
    headline: "Étudiante en pharmacie, 5e année",
    tagline: "Passionnée par le conseil au comptoir et le suivi des patients.",
    about: "J'aime expliquer simplement un traitement et prendre le temps d'écouter chaque patient.",
    location: "Lyon, France",
    photoUrl: null,
  },
  goal: {
    types: ["Stage"],
    details: "Stage de 6 mois en officine, avec du conseil aux patients.",
    availability: "Disponible dès janvier 2027",
    mobility: "",
  },
  education: [
    {
      id: "e1",
      school: "Faculté de pharmacie",
      degree: "Doctorat en pharmacie",
      period: { start: "2020", end: "", ongoing: true },
      details: "",
    },
  ],
  experiences: [
    {
      id: "x1",
      kind: "officine",
      place: "Pharmacie du Centre",
      role: "Stagiaire en officine",
      period: { start: "2025-07", end: "2025-09", ongoing: false },
      missions: "Accueillir les patients et délivrer les médicaments\nVérifier les ordonnances",
      results: "40 à 60 patients conseillés par jour",
      tools: ["Logiciel de gestion d'officine"],
      learned: "",
      reference: "",
    },
  ],
  skills: ["Dispensation et conseil", "Analyse d'ordonnances", "Rigueur", "Écoute et empathie"],
  keySkills: ["Dispensation et conseil", "Rigueur"],
  languages: [
    { id: "l1", name: "Français", level: "natif" },
    { id: "l2", name: "Anglais", level: "intermediaire" },
  ],
  certifications: [{ id: "c1", name: "Premiers secours (PSC1)", issuer: "", year: "2023" }],
  engagements: [],
  interests: ["Lecture", "Cuisine"],
  contacts: [{ kind: "email", value: "awa@exemple.com", visible: true }],
  cvPdfUrl: null,
};

const STEPS = [
  {
    number: "01",
    title: "Remplis le formulaire",
    text: "Environ 5 minutes. Des questions guidées, avec des exemples, pensées pour ce que les recruteurs veulent savoir.",
  },
  {
    number: "02",
    title: "Choisis ton style",
    text: "Un thème clair et frais ou sombre et élégant, et une adresse à ton nom.",
  },
  {
    number: "03",
    title: "Partage ton lien",
    text: "Sur WhatsApp, sur LinkedIn, dans ton CV PDF ou avec un QR code. Ta page est en ligne tout de suite.",
  },
];

const EXPECTATIONS = [
  {
    title: "Ce que tu cherches",
    text: "Stage, alternance, premier emploi, et à partir de quand tu es disponible.",
  },
  {
    title: "Des missions concrètes",
    text: "Ce que tu as fait, avec des chiffres et des résultats plutôt que de grandes phrases.",
  },
  {
    title: "Les outils que tu maîtrises",
    text: "Logiciels, méthodes, langues : des mots précis que les recruteurs recherchent.",
  },
  {
    title: "Un moyen de te joindre",
    text: "Un email ou un WhatsApp en un clic, et ton CV PDF à télécharger.",
  },
];

export default function HomePage() {
  return (
    <>
      <div className="halo">
        <header className="container-page flex items-center justify-between py-5">
          <Link href="/" className="font-display text-xl font-semibold">
            CVivant
          </Link>
          <Link href="/creer" className="btn btn-primary min-h-0 px-5 py-2.5 text-sm">
            Créer ma page
          </Link>
        </header>

        <section className="container-page grid gap-14 pb-16 pt-8 sm:pb-24 sm:pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <div>
            <Reveal>
              <p className="eyebrow">Pour les étudiants et les jeunes diplômés</p>
            </Reveal>
            <Reveal delay={80}>
              <h1 className="mt-4 text-5xl leading-[1.04] sm:text-6xl lg:text-7xl">
                Ta page web qui <span className="highlight">complète</span> ton CV
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="mt-6 max-w-xl text-lg text-muted">
                Remplis un court formulaire et obtiens en quelques minutes une belle page personnelle : ton parcours,
                tes stages, tes compétences. Un lien à partager sur WhatsApp et LinkedIn, ou à ajouter à ton CV PDF.
              </p>
            </Reveal>
            <Reveal delay={240}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/creer" className="btn btn-primary">
                  Créer ma page
                </Link>
                <a href="#exemple" className="btn btn-ghost">
                  Voir un exemple
                </a>
              </div>
            </Reveal>
            <Reveal delay={300}>
              <p className="mt-5 text-sm text-muted">
                Sans compte. Elle complète ton CV PDF, elle ne le remplace pas.
              </p>
            </Reveal>
          </div>

          <section id="exemple" aria-label="Exemple de page" className="mx-auto w-full max-w-sm scroll-mt-24">
            <Reveal delay={200}>
              <p className="eyebrow mb-3">Un exemple de page</p>
              <div className="relative max-h-[36rem] overflow-hidden rounded-[2rem]">
                <LivePreview data={SAMPLE_DATA} theme="clair" discipline={DISCIPLINES.pharmacie} />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
                  style={{ backgroundImage: "linear-gradient(to top, var(--paper), transparent)" }}
                />
              </div>
            </Reveal>
          </section>
        </section>
      </div>

      <main>
        <section id="etapes" className="bg-paper-2 py-16 sm:py-24">
          <div className="container-page">
            <Reveal>
              <p className="eyebrow">Comment ça marche</p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl">Trois étapes, cinq minutes</h2>
            </Reveal>
            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <Reveal as="li" key={step.number} delay={index * 100} className="card">
                  <p className="font-display text-4xl text-brand">{step.number}</p>
                  <h3 className="mt-3 font-display text-2xl">{step.title}</h3>
                  <p className="mt-3 text-muted">{step.text}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-16 sm:py-24">
          <div className="container-page">
            <Reveal>
              <p className="eyebrow">Pensée pour les recruteurs</p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl">Ce que les recruteurs veulent voir</h2>
              <p className="mt-4 max-w-2xl text-lg text-muted">
                Un recruteur a peu de temps. Ta page répond aux questions qu&apos;il se pose, et le formulaire te guide
                pour y répondre.
              </p>
            </Reveal>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2">
              {EXPECTATIONS.map((item, index) => (
                <Reveal as="li" key={item.title} delay={index * 80} className="card flex gap-4">
                  <span
                    aria-hidden="true"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft font-semibold text-brand"
                  >
                    ✓
                  </span>
                  <div>
                    <h3 className="font-display text-xl">{item.title}</h3>
                    <p className="mt-1 text-muted">{item.text}</p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-paper-2 py-16 sm:py-24">
          <div className="container-page grid gap-8 md:grid-cols-[1.3fr_auto] md:items-center">
            <Reveal>
              <h2 className="font-display text-3xl sm:text-5xl">
                Elle <span className="highlight">complète</span> ton CV PDF
              </h2>
              <p className="mt-4 max-w-2xl text-lg text-muted">
                Ton CV reste ton document officiel. Ta page y ajoute ce qu&apos;une feuille ne peut pas montrer : ton
                parcours qui se découvre en scrollant, tes résultats, et ton CV PDF à télécharger en un clic.
              </p>
            </Reveal>
            <Reveal delay={100}>
              <Link href="/creer" className="btn btn-primary">
                Créer ma page
              </Link>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        <p>CVivant · Ta page web qui complète ton CV</p>
      </footer>
    </>
  );
}