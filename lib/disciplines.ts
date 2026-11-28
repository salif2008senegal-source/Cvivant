// Configuration des disciplines de CVivant.
//
// Pour ajouter une discipline (médecine, chimie...) :
//   1) ajoute son identifiant dans DISCIPLINE_IDS ;
//   2) ajoute sa configuration dans DISCIPLINES (TypeScript signale ce qui manque).
// Aucun autre fichier n'est à modifier.
//
// Les questions sont pensées du point de vue du recruteur :
// missions concrètes, résultats chiffrés, outils utilisés, ce que ça a appris.

export const DISCIPLINE_IDS = ["pharmacie", "autre"] as const;
export type DisciplineId = (typeof DISCIPLINE_IDS)[number];
export const DEFAULT_DISCIPLINE: DisciplineId = "pharmacie";

/** Sections de la page publique (hors en-tête). */
export type SectionId =
  | "education"
  | "experiences"
  | "skills"
  | "certifications"
  | "engagements"
  | "interests"
  | "contact";

/** Question guidée d'une expérience ; `key` correspond à un champ de ExperienceItem. */
export type GuidedQuestion = {
  key: "missions" | "results" | "learned";
  label: string;
  hint: string;
  placeholder: string;
};

export type ExperienceKind = {
  id: string;
  label: string;
  placePlaceholder: string;
  rolePlaceholder: string;
  /** Outils et logiciels proposés à cocher pour ce type d'expérience. */
  toolSuggestions: string[];
  questions: GuidedQuestion[];
};

export type SkillGroup = {
  id: string;
  label: string;
  items: string[];
};

/** Ce que la personne recherche (la première chose que veut savoir un recruteur). */
export type GoalConfig = {
  options: string[];
  detailsPlaceholder: string;
  availabilityPlaceholder: string;
  mobilityPlaceholder: string;
};

export type DisciplineConfig = {
  id: DisciplineId;
  /** Nom affiché dans le sélecteur de discipline. */
  label: string;
  headlinePlaceholder: string;
  taglinePlaceholder: string;
  aboutPlaceholder: string;
  locationPlaceholder: string;
  goal: GoalConfig;
  educationPlaceholder: { school: string; degree: string; details: string };
  referencePlaceholder: string;
  /** Titres des sections de la page publique. */
  sectionTitles: Record<SectionId, string>;
  experienceKinds: ExperienceKind[];
  skillGroups: SkillGroup[];
  languageSuggestions: string[];
  certificationSuggestions: string[];
  engagementSuggestions: string[];
  interestSuggestions: string[];
};

/* ------------------------------------------------------------------ */
/* Éléments communs à toutes les disciplines                          */
/* ------------------------------------------------------------------ */

function guidedQuestions(missions: string, results: string, learned: string): GuidedQuestion[] {
  return [
    {
      key: "missions",
      label: "Quelles étaient tes missions concrètes ?",
      hint: "Une mission par ligne, avec un verbe d'action (accueillir, vérifier, préparer...).",
      placeholder: missions,
    },
    {
      key: "results",
      label: "Quels résultats ou chiffres peux-tu citer ?",
      hint: "Un chiffre parle plus qu'une phrase : nombre de patients par jour, erreurs évitées, temps gagné...",
      placeholder: results,
    },
    {
      key: "learned",
      label: "Qu'est-ce que cette expérience t'a appris ?",
      hint: "Une compétence ou une qualité développée, avec un exemple si possible.",
      placeholder: learned,
    },
  ];
}

const SOFT_SKILLS = [
  "Écoute et empathie",
  "Travail en équipe",
  "Rigueur",
  "Sens de l'organisation",
  "Gestion du stress",
  "Autonomie",
  "Esprit d'analyse",
  "Adaptabilité",
  "Communication",
];

const OFFICE_TOOLS = ["Pack Office", "Excel", "PowerPoint", "Canva"];

const LANGUAGES = [
  "Français",
  "Anglais",
  "Arabe",
  "Espagnol",
  "Portugais",
  "Allemand",
  "Italien",
  "Wolof",
];

const INTERESTS = [
  "Lecture",
  "Sport",
  "Voyages",
  "Cuisine",
  "Musique",
  "Photographie",
  "Cinéma",
  "Écriture",
  "Dessin",
  "Randonnée",
  "Bénévolat",
  "Jeux de société",
];

/* ------------------------------------------------------------------ */
/* Disciplines                                                        */
/* ------------------------------------------------------------------ */

export const DISCIPLINES: Record<DisciplineId, DisciplineConfig> = {
  pharmacie: {
    id: "pharmacie",
    label: "Pharmacie",
    headlinePlaceholder: "Ex : Étudiante en pharmacie, 5e année",
    taglinePlaceholder: "Ex : Passionnée par le conseil au comptoir et le suivi des patients.",
    aboutPlaceholder:
      "Ex : Je suis en 5e année de pharmacie. J'aime expliquer simplement un traitement et prendre le temps d'écouter les patients. Je cherche un stage en officine pour progresser.",
    locationPlaceholder: "Ex : Ville, pays",
    goal: {
      options: ["Stage", "Alternance", "Premier emploi", "Remplacement", "CDD / CDI"],
      detailsPlaceholder:
        "Ex : Stage de 6 mois en officine, avec du conseil et de l'accompagnement des patients.",
      availabilityPlaceholder: "Ex : Disponible dès janvier 2027",
      mobilityPlaceholder: "Ex : Mobile dans toute la région, permis B",
    },
    educationPlaceholder: {
      school: "Ex : Faculté de pharmacie",
      degree: "Ex : Doctorat en pharmacie (5e année)",
      details: "Ex : Filière officine, mémoire sur l'observance des traitements.",
    },
    referencePlaceholder: "Ex : Dr Martin, pharmacien titulaire (recommandation sur demande)",
    sectionTitles: {
      education: "Formation",
      experiences: "Stages et expériences",
      skills: "Compétences",
      certifications: "Certifications et formations",
      engagements: "Engagements",
      interests: "Centres d'intérêt",
      contact: "Me contacter",
    },
    experienceKinds: [
      {
        id: "officine",
        label: "Stage en officine",
        placePlaceholder: "Ex : Pharmacie du Centre",
        rolePlaceholder: "Ex : Stagiaire en officine",
        toolSuggestions: [
          "Logiciel de gestion d'officine",
          "Dossier pharmaceutique",
          "Pack Office",
          "Robot de dispensation",
        ],
        questions: guidedQuestions(
          "Ex :\nAccueillir les patients et délivrer les médicaments\nVérifier les ordonnances et repérer les interactions\nPréparer les commandes et ranger le stock",
          "Ex : 40 à 60 patients conseillés par jour, 0 erreur de délivrance sur 8 semaines.",
          "Ex : À expliquer un traitement avec des mots simples et à rester calme aux heures de forte affluence.",
        ),
      },
      {
        id: "hopital",
        label: "Stage à l'hôpital",
        placePlaceholder: "Ex : Pharmacie hospitalière du CHU",
        rolePlaceholder: "Ex : Externe en pharmacie hospitalière",
        toolSuggestions: [
          "Logiciel de prescription",
          "Dossier patient informatisé",
          "Pack Office",
          "Hotte à flux laminaire",
        ],
        questions: guidedQuestions(
          "Ex :\nAnalyser les prescriptions du service\nParticiper à la préparation des traitements\nGérer les stocks et les dotations du service",
          "Ex : Une erreur de dosage repérée avant dispensation, 120 lignes de prescription analysées par semaine.",
          "Ex : Le travail en équipe avec les médecins et les infirmiers, et l'importance de la traçabilité.",
        ),
      },
      {
        id: "industrie",
        label: "Stage en industrie",
        placePlaceholder: "Ex : Laboratoire pharmaceutique",
        rolePlaceholder: "Ex : Stagiaire en assurance qualité",
        toolSuggestions: [
          "Excel",
          "Logiciel de gestion qualité",
          "Pack Office",
          "Système de traçabilité des lots",
        ],
        questions: guidedQuestions(
          "Ex :\nRéaliser des contrôles qualité sur les lots\nRédiger et mettre à jour des procédures\nSuivre la production selon les Bonnes Pratiques de Fabrication",
          "Ex : 15 lots contrôlés, 3 procédures mises à jour, un écart détecté et corrigé.",
          "Ex : Comment un médicament est fabriqué, contrôlé puis libéré, étape par étape.",
        ),
      },
      {
        id: "laboratoire",
        label: "Stage en laboratoire d'analyses",
        placePlaceholder: "Ex : Laboratoire d'analyses médicales",
        rolePlaceholder: "Ex : Stagiaire en biologie médicale",
        toolSuggestions: [
          "Automate d'analyses",
          "Microscope",
          "Logiciel de laboratoire",
          "Excel",
        ],
        questions: guidedQuestions(
          "Ex :\nRéaliser des prélèvements\nPréparer et analyser des échantillons\nSaisir et valider les résultats",
          "Ex : Environ 80 échantillons traités par jour, résultats rendus dans les délais.",
          "Ex : La rigueur nécessaire pour garantir des résultats fiables.",
        ),
      },
      {
        id: "autre",
        label: "Autre expérience (job, bénévolat...)",
        placePlaceholder: "Ex : Association, entreprise...",
        rolePlaceholder: "Ex : Bénévole, vendeuse...",
        toolSuggestions: ["Pack Office", "Canva", "Caisse enregistreuse"],
        questions: guidedQuestions(
          "Ex :\nAccueillir le public\nOrganiser des actions\nAider l'équipe au quotidien",
          "Ex : 200 visiteurs accueillis, un événement organisé de A à Z.",
          "Ex : À m'organiser, à communiquer clairement et à rester calme sous pression.",
        ),
      },
    ],
    skillGroups: [
      {
        id: "metier",
        label: "Mon métier",
        items: [
          "Dispensation et conseil",
          "Analyse d'ordonnances",
          "Préparations magistrales",
          "Gestion des stocks et commandes",
          "Pharmacovigilance",
          "Pharmacie clinique",
          "Conciliation médicamenteuse",
          "Éducation thérapeutique du patient",
          "Contrôle qualité",
          "Assurance qualité",
          "Bonnes Pratiques de Fabrication (BPF)",
          "Veille réglementaire",
          "Pharmacologie",
          "Galénique",
        ],
      },
      { id: "humain", label: "Qualités humaines", items: SOFT_SKILLS },
      {
        id: "outils",
        label: "Outils",
        items: ["Logiciel de gestion d'officine", ...OFFICE_TOOLS],
      },
    ],
    languageSuggestions: LANGUAGES,
    certificationSuggestions: [
      "Premiers secours (PSC1)",
      "Éducation thérapeutique du patient",
      "Vaccination en officine",
      "Bonnes Pratiques de Fabrication (BPF)",
      "Hygiène hospitalière",
    ],
    engagementSuggestions: [
      "Association étudiante",
      "Bénévolat",
      "Campagnes de prévention santé",
      "Tutorat d'étudiants",
      "Délégué(e) de promotion",
    ],
    interestSuggestions: INTERESTS,
  },

  autre: {
    id: "autre",
    label: "Autre domaine",
    headlinePlaceholder: "Ex : Étudiant en droit, master 2",
    taglinePlaceholder: "Ex : Curieux, rigoureux et toujours prêt à apprendre.",
    aboutPlaceholder:
      "Ex : Je suis en dernière année de master. J'aime les défis et le travail en équipe. Je cherche un premier poste pour mettre en pratique ce que j'ai appris.",
    locationPlaceholder: "Ex : Ville, pays",
    goal: {
      options: ["Stage", "Alternance", "Premier emploi", "CDD / CDI", "Freelance"],
      detailsPlaceholder: "Ex : Stage de 6 mois en communication, dans une équipe à taille humaine.",
      availabilityPlaceholder: "Ex : Disponible dès septembre",
      mobilityPlaceholder: "Ex : Mobile en France, télétravail possible",
    },
    educationPlaceholder: {
      school: "Ex : Université de...",
      degree: "Ex : Master en gestion",
      details: "Ex : Spécialité marketing, mémoire sur la fidélisation client.",
    },
    referencePlaceholder: "Ex : Mme Dupont, responsable d'équipe (recommandation sur demande)",
    sectionTitles: {
      education: "Formation",
      experiences: "Expériences",
      skills: "Compétences",
      certifications: "Certifications",
      engagements: "Engagements",
      interests: "Centres d'intérêt",
      contact: "Me contacter",
    },
    experienceKinds: [
      {
        id: "stage",
        label: "Stage",
        placePlaceholder: "Ex : Nom de l'entreprise ou de l'organisation",
        rolePlaceholder: "Ex : Stagiaire en communication",
        toolSuggestions: ["Pack Office", "Excel", "PowerPoint", "Canva"],
        questions: guidedQuestions(
          "Ex :\nPréparer des documents pour l'équipe\nParticiper aux projets en cours\nPrésenter mes résultats à mon responsable",
          "Ex : 3 projets suivis, un rapport livré dans les délais.",
          "Ex : À m'organiser, à travailler en équipe et à respecter les délais.",
        ),
      },
      {
        id: "emploi",
        label: "Emploi ou job étudiant",
        placePlaceholder: "Ex : Nom de l'employeur",
        rolePlaceholder: "Ex : Conseiller de vente",
        toolSuggestions: ["Caisse enregistreuse", "Pack Office"],
        questions: guidedQuestions(
          "Ex :\nAccueillir les clients\nTenir la caisse\nAider à organiser le magasin",
          "Ex : Environ 100 clients servis par jour, aucune erreur de caisse sur 3 mois.",
          "Ex : À gérer le stress et à communiquer avec des personnes très différentes.",
        ),
      },
      {
        id: "benevolat",
        label: "Bénévolat",
        placePlaceholder: "Ex : Nom de l'association",
        rolePlaceholder: "Ex : Bénévole",
        toolSuggestions: ["Canva", "Réseaux sociaux", "Pack Office"],
        questions: guidedQuestions(
          "Ex :\nOrganiser des événements\nAccueillir les participants\nCoordonner une équipe de bénévoles",
          "Ex : 150 participants accueillis, 12 bénévoles coordonnés.",
          "Ex : L'importance de l'écoute et de l'engagement collectif.",
        ),
      },
      {
        id: "projet",
        label: "Projet ou mission",
        placePlaceholder: "Ex : Nom du projet",
        rolePlaceholder: "Ex : Responsable du projet",
        toolSuggestions: ["Excel", "PowerPoint", "Trello"],
        questions: guidedQuestions(
          "Ex :\nDéfinir les objectifs\nRépartir les tâches dans l'équipe\nSuivre l'avancement chaque semaine",
          "Ex : Projet livré à temps, présenté devant un jury de 5 personnes.",
          "Ex : À coordonner un groupe et à ajuster le plan quand c'est nécessaire.",
        ),
      },
    ],
    skillGroups: [
      {
        id: "savoir-faire",
        label: "Savoir-faire",
        items: [
          "Rédaction",
          "Analyse de données",
          "Gestion de projet",
          "Relation client",
          "Recherche d'information",
          "Prise de parole en public",
        ],
      },
      { id: "humain", label: "Qualités humaines", items: SOFT_SKILLS },
      { id: "outils", label: "Outils", items: OFFICE_TOOLS },
    ],
    languageSuggestions: LANGUAGES,
    certificationSuggestions: ["Premiers secours (PSC1)", "TOEIC", "Certification en informatique"],
    engagementSuggestions: [
      "Association étudiante",
      "Bénévolat",
      "Tutorat d'étudiants",
      "Délégué(e) de promotion",
    ],
    interestSuggestions: INTERESTS,
  },
};

export const DISCIPLINE_LIST: DisciplineConfig[] = DISCIPLINE_IDS.map((id) => DISCIPLINES[id]);

export function isDisciplineId(value: string): value is DisciplineId {
  return (DISCIPLINE_IDS as readonly string[]).includes(value);
}

/** Retourne la config d'une discipline, ou celle par défaut si l'identifiant est inconnu. */
export function getDiscipline(id: string): DisciplineConfig {
  return isDisciplineId(id) ? DISCIPLINES[id] : DISCIPLINES[DEFAULT_DISCIPLINE];
}