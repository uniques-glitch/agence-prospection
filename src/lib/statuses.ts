// Statuts d'une marque, dans l'ordre du parcours.
export const BRAND_STATUSES = {
  a_enrichir: "Sans email",
  a_rediger: "À rédiger",
  a_valider: "À valider",
  prete: "Prête à envoyer",
  envoyee: "Email envoyé",
  modele_envoye: "Modèle de lettre envoyé",
  lettre_recue: "Lettre reçue",
  rendez_vous: "Rendez-vous",
  plus_tard: "À relancer plus tard",
  perdue: "Pas intéressée",
  opposee: "Opposée (stop)",
  ecartee: "Écartée",
} as const;

export type BrandStatus = keyof typeof BRAND_STATUSES;

export function isBrandStatus(value: string): value is BrandStatus {
  return value in BRAND_STATUSES;
}

export const STEP_LABELS: Record<string, string> = {
  email1: "Email 1 (jour 0)",
  relance1: "Relance 1 (jour 4)",
  relance2: "Relance 2 (jour 9)",
};
