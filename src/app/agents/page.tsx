import { requireUser } from "@/lib/auth";
import { AGENT_ORDER, AGENT_SETTINGS, AGENTS, getAgentSettings, isAgentName, spentThisMonthUsd } from "@/lib/agents/config";
import { AGENT_MODEL, hasApiKey } from "@/lib/agents/llm";
import { parisTime, recentRuns, RUN_STATUS } from "@/lib/agents/runs";
import { formatUsd } from "@/lib/agents/usage";
import { runAgentAction, saveAgentSettingsAction } from "../actions";
import { AutoRefresh } from "../AutoRefresh";

export const dynamic = "force-dynamic";

const LATER = [
  { label: "Envoi", description: "Enverra les emails validés, au rythme prévu. Attend la société, le nom de l'app et la boîte d'envoi." },
  { label: "Réponses", description: "Lira les réponses des marques et proposera la suite (modèle de lettre, rendez-vous, désinscription). Attend la boîte d'envoi." },
];

export default async function AgentsPage() {
  await requireUser();
  const [runs, settings, spent] = await Promise.all([recentRuns(40), getAgentSettings(), spentThisMonthUsd()]);
  const keyOk = hasApiKey();
  const running = new Set(runs.filter((r) => r.status === "en_cours").map((r) => r.agent));
  const budget = Number(settings.agents_budget_usd);

  return (
    <>
      <AutoRefresh active={running.size > 0} />
      <h1>Agents</h1>
      {!keyOk && (
        <p className="notice">
          La clé API Claude n&apos;est pas encore installée. Ajoutez la ligne <code>ANTHROPIC_API_KEY=…</code> au fichier{" "}
          <code>.env</code> du serveur, puis redémarrez le site.
        </p>
      )}
      <p className="muted">
        Dépensé ce mois-ci : <strong>{formatUsd(spent)}</strong> sur un plafond de {formatUsd(budget)}. Les agents s&apos;arrêtent
        au plafond. Modèle : {AGENT_MODEL}.{" "}
        {settings.agents_auto === "oui" ? "Passage automatique chaque matin." : "Passage automatique désactivé."}
      </p>

      <div className="row" style={{ marginBottom: 16 }}>
        <form action={runAgentAction}>
          <input type="hidden" name="agent" value="tout" />
          <button className="primary" type="submit" disabled={!keyOk || running.size > 0}>
            Lancer tous les agents
          </button>
        </form>
        <span className="muted">Dans l&apos;ordre : Sourcing, Enrichissement, Rédaction, Chef d&apos;agence.</span>
      </div>

      <div className="agents">
        {AGENT_ORDER.map((name) => {
          const last = runs.find((r) => r.agent === name);
          const busy = running.has(name);
          return (
            <section key={name} className="card agent">
              <h3>{AGENTS[name].label}</h3>
              <p>{AGENTS[name].description}</p>
              <p className="muted">
                {busy ? (
                  <span className="badge">Au travail…</span>
                ) : last ? (
                  <>
                    Dernier passage {parisTime(last.started_at)} : {RUN_STATUS[last.status] ?? last.status}.{" "}
                    <span className="run-text" title={last.error ?? last.summary ?? ""}>{last.error ?? last.summary ?? ""}</span>
                  </>
                ) : (
                  "Jamais lancé."
                )}
              </p>
              <form action={runAgentAction}>
                <input type="hidden" name="agent" value={name} />
                <button className="secondary" type="submit" disabled={!keyOk || busy}>
                  Lancer maintenant
                </button>
              </form>
            </section>
          );
        })}
        {LATER.map((a) => (
          <section key={a.label} className="card agent later">
            <h3>{a.label}</h3>
            <p>{a.description}</p>
            <p className="muted"><span className="badge">Plus tard</span></p>
          </section>
        ))}
      </div>

      <h2>Réglages des agents</h2>
      <form action={saveAgentSettingsAction} className="card" key={JSON.stringify(settings)}>
        <div className="grid2">
          {Object.entries(AGENT_SETTINGS).map(([key, def]) => (
            <div key={key}>
              <label htmlFor={key}>{def.label}</label>
              {key === "agents_auto" ? (
                <select id={key} name={key} defaultValue={settings.agents_auto}>
                  <option value="oui">Oui</option>
                  <option value="non">Non</option>
                </select>
              ) : (
                <input id={key} name={key} inputMode="decimal" defaultValue={settings[key as keyof typeof settings]} />
              )}
            </div>
          ))}
        </div>
        <div className="row">
          <button className="secondary" type="submit">Enregistrer</button>
        </div>
      </form>

      <h2>Journal des agents</h2>
      {runs.length === 0 ? (
        <p className="muted">Aucun passage pour l&apos;instant.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Agent</th>
              <th className="hide-mobile">Lancé par</th>
              <th>Résultat</th>
              <th className="hide-mobile">Coût</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => (
              <tr key={r.id}>
                <td>{parisTime(r.started_at)}</td>
                <td>{isAgentName(r.agent) ? AGENTS[r.agent].label : r.agent}</td>
                <td className="hide-mobile">{r.user_name ?? "Automatique"}</td>
                <td>
                  <span className={`badge ${r.status === "erreur" || r.status === "bloque" ? "warn" : r.status === "termine" ? "ok" : ""}`}>
                    {RUN_STATUS[r.status] ?? r.status}
                  </span>{" "}
                  <span className="run-text" title={r.error ?? r.summary ?? ""}>{r.error ?? r.summary ?? ""}</span>
                </td>
                <td className="hide-mobile">{formatUsd(Number(r.cost_usd))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
