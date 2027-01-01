/** Display names for the platform's courses, pages and review categories (shared vocabulary). */
export const COURSE_LABELS: Record<string, string> = {
  "java-avance": "Java Avancé",
  "java-academy": "Java Avancé",
  "base-de-donnees": "Bases de données",
  "coo-uml": "COO en UML",
  "recherche-operationnelle": "Recherche opérationnelle",
  general: "Général",
};

export const CATEGORY_LABELS: Record<string, string> = {
  content: "Contenu",
  studio: "Studio / Lab",
  bug: "Bug",
  suggestion: "Suggestion",
  ux: "Interface",
};

export const PAGE_LABELS: Record<string, string> = {
  index: "Accueil",
  java: "Java Avancé",
  bdd: "Bases de données",
  uml: "COO en UML",
  ro: "Recherche opérationnelle",
  reviews: "Avis",
};

export const label = (map: Record<string, string>, key: string | undefined) => (key ? map[key] ?? key : "–");
