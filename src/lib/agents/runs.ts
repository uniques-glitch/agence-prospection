import { query } from "../db";

export interface AgentRun {
  id: number;
  agent: string;
  status: string;
  started_at: Date;
  finished_at: Date | null;
  items: number;
  summary: string | null;
  report: string | null;
  error: string | null;
  cost_usd: string;
  user_name: string | null;
}

export async function recentRuns(limit: number): Promise<AgentRun[]> {
  return query<AgentRun>(
    `SELECT r.*, u.name AS user_name FROM agent_runs r
     LEFT JOIN users u ON u.id = r.triggered_by
     ORDER BY r.started_at DESC LIMIT $1`,
    [limit],
  );
}

export async function lastReport(): Promise<AgentRun | null> {
  const rows = await query<AgentRun>(
    `SELECT r.*, NULL AS user_name FROM agent_runs r
     WHERE agent = 'chef' AND status = 'termine' AND report IS NOT NULL
     ORDER BY started_at DESC LIMIT 1`,
  );
  return rows[0] ?? null;
}

export const RUN_STATUS: Record<string, string> = {
  en_cours: "En cours",
  termine: "Terminé",
  erreur: "Erreur",
  bloque: "Pas lancé",
};

export function parisTime(d: Date): string {
  return d.toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" });
}
