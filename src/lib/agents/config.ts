import { query } from "../db";

export const AGENTS = {
  sourcing: {
    label: "Sourcing",
    description:
      "Cherche de nouvelles marques de prêt-à-porter, en France et à l'étranger, avec leur site officiel. Écarte les doublons. Pour une société française, vérifie l'annuaire officiel et l'opposition à la prospection.",
  },
  enrichissement: {
    label: "Enrichissement",
    description:
      "Lit le site de chaque marque : email publié, prénom du contact s'il est écrit, détail précis à citer, SIREN dans les mentions légales. Une adresse qui n'est pas écrite sur le site n'est jamais retenue.",
  },
  redaction: {
    label: "Rédaction",
    description:
      "Prépare les emails des marques complètes (email, détail) dans la bonne langue, puis les relit et corrige la tournure. Les emails arrivent « À valider » : rien ne part sans un associé.",
  },
  chef: {
    label: "Chef d'agence",
    description: "Fait le point du jour : ce que les agents ont fait, ce qui attend les associés, ce qui bloque.",
  },
} as const;

export type AgentName = keyof typeof AGENTS;
export const AGENT_ORDER: AgentName[] = ["sourcing", "enrichissement", "redaction", "chef"];

export function isAgentName(s: string): s is AgentName {
  return s in AGENTS;
}

// Réglages des agents, enregistrés dans la table settings.
export const AGENT_SETTINGS = {
  agents_budget_usd: { label: "Plafond mensuel des agents (en dollars)", default: "10" },
  agents_auto: { label: "Lancement automatique chaque matin", default: "oui" },
  sourcing_per_run: { label: "Nouvelles marques cherchées par passage", default: "10" },
  enrich_per_run: { label: "Marques lues par passage (enrichissement)", default: "15" },
  redaction_per_run: { label: "Marques rédigées par passage", default: "15" },
} as const;

export type AgentSettingKey = keyof typeof AGENT_SETTINGS;

export async function getAgentSettings(): Promise<Record<AgentSettingKey, string>> {
  const keys = Object.keys(AGENT_SETTINGS);
  const rows = await query<{ key: string; value: string }>("SELECT key, value FROM settings WHERE key = ANY($1)", [keys]);
  const out = Object.fromEntries(
    Object.entries(AGENT_SETTINGS).map(([k, v]) => [k, v.default]),
  ) as Record<AgentSettingKey, string>;
  for (const r of rows) if (r.value.trim()) out[r.key as AgentSettingKey] = r.value.trim();
  return out;
}

export function settingNumber(value: string, fallback: number, max: number): number {
  const n = Number(value.replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(n, max);
}

export async function spentThisMonthUsd(): Promise<number> {
  const rows = await query<{ total: string | null }>(
    "SELECT sum(cost_usd) AS total FROM agent_runs WHERE started_at >= date_trunc('month', now())",
  );
  return Number(rows[0]?.total ?? 0);
}
