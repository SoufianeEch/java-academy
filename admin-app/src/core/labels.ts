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

export const AUDIT_ACTIONS: Record<string, string> = {
  block_email: "E-mail bloqué", unblock_email: "E-mail débloqué", block_ip: "IP bloquée", unblock_ip: "IP débloquée",
  toggle_flag: "Option modifiée", toggle_service: "Service modifié", delete_review: "Avis supprimé",
  power_on: "Plateforme remise en ligne", power_off: "Plateforme mise hors ligne", update_limits: "Limites modifiées",
  update_platform: "Plateforme modifiée", update_alerts_config: "Alertes modifiées", test_webhook: "Webhook testé",
  export_backup: "Sauvegarde exportée", restart_server: "Serveur redémarré", disconnect_user: "Utilisateur déconnecté",
};
export const auditAction = (a: string) => AUDIT_ACTIONS[a] ?? AUDIT_ACTIONS[a.replace(/^maintenance_/, "")] ?? a.replaceAll("_", " ");
