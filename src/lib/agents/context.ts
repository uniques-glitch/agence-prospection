import type { UsageTotals } from "./usage";

export interface AgentContext {
  usage: UsageTotals;
  budgetLeftUsd: () => number; // ce qui reste du plafond mensuel, en comptant l'exécution en cours
}

export interface AgentResult {
  items: number;
  summary: string;
  report?: string;
}

export const STYLE_RULES =
  "Écris simplement et directement, sans formules commerciales ni superlatifs. N'invente jamais un fait, un nom, une adresse ou un chiffre.";

export function normalizeName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function domainOf(site: string | null | undefined): string | null {
  if (!site) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(site) ? site : "https://" + site);
    return u.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}
