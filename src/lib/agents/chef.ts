import { query } from "../db";
import { getSettings, missingSettings } from "../settings";
import { BRAND_STATUSES, isBrandStatus } from "../statuses";
import { AGENTS, getAgentSettings, isAgentName, spentThisMonthUsd } from "./config";
import { STYLE_RULES, type AgentContext, type AgentResult } from "./context";
import { callAgent } from "./llm";
import { formatUsd } from "./usage";

const TOOL = {
  name: "point_du_jour",
  description: "Rend le point du jour pour les associés.",
  input_schema: {
    type: "object" as const,
    properties: { texte: { type: "string" } },
    required: ["texte"],
    additionalProperties: false,
  },
};

export async function runChef(ctx: AgentContext): Promise<AgentResult> {
  const [counts, runs, drafts, opp, settings, agentSettings, spent] = await Promise.all([
    query<{ status: string; n: string }>("SELECT status, count(*) AS n FROM brands GROUP BY status"),
    query<{ agent: string; status: string; summary: string | null; error: string | null }>(
      `SELECT agent, status, summary, error FROM agent_runs
       WHERE started_at > now() - interval '24 hours' AND agent <> 'chef' ORDER BY started_at`,
    ),
    query<{ n: string }>("SELECT count(*) AS n FROM drafts WHERE status = 'a_valider'"),
    query<{ n: string }>(
      "SELECT count(*) AS n FROM brands WHERE lower(coalesce(sirene_opposition, '')) LIKE 'oui%' AND status = 'a_rediger'",
    ),
    getSettings(),
    getAgentSettings(),
    spentThisMonthUsd(),
  ]);
  const facts = [
    "Marques par statut : " +
      counts.map((c) => `${isBrandStatus(c.status) ? BRAND_STATUSES[c.status] : c.status} ${c.n}`).join(", "),
    `Emails à valider : ${drafts[0]?.n ?? 0}`,
    `Marques en opposition SIRENE en attente d'une décision des associés : ${opp[0]?.n ?? 0}`,
    `Réglages manquants pour l'envoi : ${missingSettings(settings).join(", ") || "aucun"}`,
    `Dépense des agents ce mois-ci : ${formatUsd(spent)} sur un plafond de ${agentSettings.agents_budget_usd} $`,
    "Envoi des emails : pas encore branché (société et boîte d'envoi à créer).",
    "Exécutions des dernières 24 h :",
    ...(runs.length
      ? runs.map((r) => `- ${isAgentName(r.agent) ? AGENTS[r.agent].label : r.agent} : ${r.status}. ${r.summary ?? ""} ${r.error ?? ""}`)
      : ["- aucune"]),
  ].join("\n");

  const result = await callAgent<{ texte: string }>({
    system: `Tu es le chef d'agence. Tu fais chaque matin un point court pour trois associés qui préparent le lancement d'une application. ${STYLE_RULES}`,
    prompt: `Voici les faits du jour :
${facts}

Écris le point du jour en français : 4 à 7 phrases courtes, sans titre ni liste. Dis ce que les agents ont fait, ce qui attend les associés (en premier, les emails à valider), et ce qui bloque. N'ajoute aucun fait absent de la liste.
Rends le texte avec l'outil point_du_jour.`,
    finalTool: TOOL,
    usage: ctx.usage,
    effort: "low",
  });
  return { items: 0, summary: "Point du jour rédigé.", report: result.texte.trim() };
}
