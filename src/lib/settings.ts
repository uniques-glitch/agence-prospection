import { query } from "./db";

// Réglages communs à toute l'agence. Tant qu'ils sont vides, l'envoi reste bloqué.
export const SETTING_FIELDS = [
  { key: "app_name", label: "Nom de l'application", placeholder: "App", hint: "Look & Buy ou Glimora : pas encore décidé." },
  { key: "raison_sociale", label: "Raison sociale", placeholder: "Raison sociale", hint: "La société n'existe pas encore." },
  { key: "siren", label: "SIREN", placeholder: "SIREN", hint: "9 chiffres, connu après l'immatriculation." },
  { key: "ville_siege", label: "Ville du siège", placeholder: "Ville du siège", hint: "Rennes pour l'instant." },
  { key: "lien_confidentialite", label: "Lien vers la page de confidentialité", placeholder: "Lien confidentialité", hint: "" },
  { key: "lien_desinscription", label: "Lien de désinscription", placeholder: "Lien désinscription", hint: "" },
  { key: "adresse_envoi", label: "Adresse d'envoi", placeholder: "Adresse d'envoi", hint: "L'adresse pro de Tiago, sur le domaine de l'app." },
] as const;

export type SettingKey = (typeof SETTING_FIELDS)[number]["key"];

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const rows = await query<{ key: string; value: string }>("SELECT key, value FROM settings");
  const map = Object.fromEntries(SETTING_FIELDS.map((f) => [f.key, ""])) as Record<SettingKey, string>;
  for (const r of rows) if (r.key in map) map[r.key as SettingKey] = r.value;
  return map;
}

export function missingSettings(settings: Record<SettingKey, string>): string[] {
  return SETTING_FIELDS.filter((f) => !settings[f.key]?.trim()).map((f) => f.label);
}

// Valeurs utilisées pour remplir les modèles d'une marque.
export function placeholderValues(
  settings: Record<SettingKey, string>,
  brand: { name: string; contact_first_name: string | null; detail: string | null; email_source: string | null },
): Record<string, string | null> {
  return {
    App: settings.app_name,
    "Raison sociale": settings.raison_sociale,
    SIREN: settings.siren,
    "Ville du siège": settings.ville_siege,
    "Lien confidentialité": settings.lien_confidentialite,
    "Lien désinscription": settings.lien_desinscription,
    Marque: brand.name,
    Prénom: brand.contact_first_name,
    détail: brand.detail,
    source: brand.email_source,
  };
}
