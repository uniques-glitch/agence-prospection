import { query } from "../db";
import { AGENTS, getAgentSettings, settingNumber, spentThisMonthUsd, type AgentName } from "./config";
import type { AgentContext, AgentResult } from "./context";
import { runChef } from "./chef";
import { runEnrichment } from "./enrichment";
import { hasApiKey } from "./llm";
import { runRedaction } from "./redaction";
import { runSourcing } from "./sourcing";
import { emptyUsage } from "./usage";

const RUNNERS: Record<AgentName, (ctx: AgentContext) => Promise<AgentResult>> = {
  sourcing: runSourcing,
  enrichissement: runEnrichment,
  redaction: runRedaction,
  chef: runChef,
};

// Une exécution « en cours » depuis plus de 30 minutes est considérée comme interrompue.
async function isRunning(agent: AgentName): Promise<boolean> {
  await query(
    `UPDATE agent_runs SET status = 'erreur', error = 'Interrompue (serveur redémarré ?)', finished_at = now()
     WHERE status = 'en_cours' AND started_at < now() - interval '30 minutes'`,
  );
  const rows = await query("SELECT 1 FROM agent_runs WHERE agent = $1 AND status = 'en_cours'", [agent]);
  return rows.length > 0;
}

// Pourquoi un agent ne peut pas partir maintenant, ou null s'il peut.
export async function cannotStart(agent: AgentName): Promise<string | null> {
  if (!hasApiKey()) return "La clé API Claude n'est pas encore installée sur le serveur.";
  if (await isRunning(agent)) return `L'agent ${AGENTS[agent].label} travaille déjà.`;
  const settings = await getAgentSettings();
  const budget = settingNumber(settings.agents_budget_usd, 10, 1000);
  if ((await spentThisMonthUsd()) >= budget) return "Le plafond mensuel des agents est atteint.";
  return null;
}

// Démarre un agent : l'exécution est enregistrée tout de suite, le travail continue en arrière-plan.
// userId vide = lancement automatique.
export async function startAgent(
  agent: AgentName,
  userId: number | null,
): Promise<{ id: number; status: string; done: Promise<string> }> {
  const blocked = await cannotStart(agent);
  if (blocked) {
    const rows = await query<{ id: number }>(
      `INSERT INTO agent_runs (agent, status, triggered_by, finished_at, error)
       VALUES ($1, 'bloque', $2, now(), $3) RETURNING id`,
      [agent, userId, blocked],
    );
    return { id: rows[0].id, status: "bloque", done: Promise.resolve("bloque") };
  }
  const rows = await query<{ id: number }>(
    "INSERT INTO agent_runs (agent, triggered_by) VALUES ($1, $2) RETURNING id",
    [agent, userId],
  );
  const id = rows[0].id;
  return { id, status: "en_cours", done: execute(agent, id) };
}

async function execute(agent: AgentName, id: number): Promise<string> {
  const settings = await getAgentSettings();
  const budget = settingNumber(settings.agents_budget_usd, 10, 1000);
  const spentBefore = await spentThisMonthUsd();
  const usage = emptyUsage();
  const ctx: AgentContext = { usage, budgetLeftUsd: () => budget - spentBefore - usage.costUsd };

  let status = "termine";
  let result: AgentResult | null = null;
  let error: string | null = null;
  try {
    result = await RUNNERS[agent](ctx);
  } catch (e) {
    status = "erreur";
    error = (e as Error).message;
  }
  await query(
    `UPDATE agent_runs SET status = $2, finished_at = now(), items = $3, summary = $4, report = $5, error = $6,
       input_tokens = $7, output_tokens = $8, web_searches = $9, cost_usd = $10
     WHERE id = $1`,
    [
      id,
      status,
      result?.items ?? 0,
      result?.summary ?? null,
      result?.report ?? null,
      error,
      usage.inputTokens,
      usage.outputTokens,
      usage.webSearches,
      usage.costUsd.toFixed(4),
    ],
  );
  return status;
}

export async function runAgent(agent: AgentName, userId: number | null): Promise<{ id: number; status: string }> {
  const started = await startAgent(agent, userId);
  return { id: started.id, status: await started.done };
}

// Tous les agents dans l'ordre : trouver, compléter, rédiger, puis faire le point.
export async function runAll(userId: number | null): Promise<string[]> {
  const out: string[] = [];
  for (const agent of ["sourcing", "enrichissement", "redaction", "chef"] as AgentName[]) {
    const r = await runAgent(agent, userId);
    out.push(`${AGENTS[agent].label} : ${r.status}`);
  }
  return out;
}
