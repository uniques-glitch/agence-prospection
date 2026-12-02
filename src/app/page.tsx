import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { AGENTS, isAgentName } from "@/lib/agents/config";
import { hasApiKey } from "@/lib/agents/llm";
import { lastReport, parisTime, recentRuns, RUN_STATUS } from "@/lib/agents/runs";
import { BRAND_STATUSES } from "@/lib/statuses";
import { AutoRefresh } from "./AutoRefresh";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await requireUser();
  const [counts, agentFound, toValidate, report, runs] = await Promise.all([
    query<{ status: string; n: string }>("SELECT status, count(*) AS n FROM brands GROUP BY status"),
    query<{ n: string }>("SELECT count(*) AS n FROM brands WHERE source = 'agent'"),
    query<{ n: string }>("SELECT count(*) AS n FROM drafts WHERE status = 'a_valider'"),
    lastReport(),
    recentRuns(6),
  ]);
  const countOf = (s: string) => Number(counts.find((c) => c.status === s)?.n ?? 0);
  const total = counts.reduce((sum, c) => sum + Number(c.n), 0);
  const running = runs.some((r) => r.status === "en_cours");
  const kpis = [
    { label: "Marques", value: total, href: "/marques" },
    { label: "Trouvées par les agents", value: Number(agentFound[0]?.n ?? 0), href: "/marques" },
    { label: "Emails à valider", value: Number(toValidate[0]?.n ?? 0), href: "/marques?statut=a_valider" },
    { label: "Prêtes à envoyer", value: countOf("prete"), href: "/marques?statut=prete" },
    { label: "Lettres reçues", value: countOf("lettre_recue"), href: "/marques?statut=lettre_recue" },
  ];
  const max = Math.max(1, ...counts.map((c) => Number(c.n)));

  return (
    <>
      <AutoRefresh active={running} />
      <h1>Tableau de bord</h1>
      {!hasApiKey() && (
        <p className="notice">
          Les agents attendent la clé API Claude. Une fois la clé ajoutée au fichier <code>.env</code> du serveur,
          ils pourront travailler. <Link href="/agents">Voir les agents</Link>
        </p>
      )}

      <div className="kpis">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="kpi">
            <span className="kpi-value">{k.value}</span>
            <span className="kpi-label">{k.label}</span>
          </Link>
        ))}
      </div>

      <h2>Point du jour</h2>
      <section className="card">
        {report ? (
          <>
            <p className="report">{report.report}</p>
            <p className="muted">Chef d&apos;agence, {parisTime(report.started_at)}</p>
          </>
        ) : (
          <p className="muted">Pas encore de point du jour. Il sera écrit par le chef d&apos;agence au premier passage des agents.</p>
        )}
      </section>

      <div className="grid2">
        <section>
          <h2>Où en sont les marques</h2>
          <div className="card">
            {total === 0 ? (
              <p className="muted">Aucune marque pour l&apos;instant.</p>
            ) : (
              Object.entries(BRAND_STATUSES)
                .filter(([key]) => countOf(key) > 0)
                .map(([key, label]) => (
                  <Link key={key} href={`/marques?statut=${key}`} className="bar">
                    <span className="bar-label">{label}</span>
                    <span className="bar-track"><span style={{ width: `${(countOf(key) / max) * 100}%` }} /></span>
                    <span className="bar-n">{countOf(key)}</span>
                  </Link>
                ))
            )}
          </div>
        </section>
        <section>
          <h2>Derniers passages des agents</h2>
          <div className="card">
            {runs.length === 0 ? (
              <p className="muted">Aucun passage pour l&apos;instant.</p>
            ) : (
              <ul className="runs">
                {runs.map((r) => (
                  <li key={r.id}>
                    <strong>{isAgentName(r.agent) ? AGENTS[r.agent].label : r.agent}</strong>{" "}
                    <span className={`badge ${r.status === "erreur" || r.status === "bloque" ? "warn" : r.status === "termine" ? "ok" : ""}`}>
                      {RUN_STATUS[r.status] ?? r.status}
                    </span>{" "}
                    <span className="muted">{parisTime(r.started_at)}</span>
                    <div className="muted"><span className="run-text" title={r.error ?? r.summary ?? ""}>{r.error ?? r.summary ?? ""}</span></div>
                  </li>
                ))}
              </ul>
            )}
            <p><Link href="/agents">Tous les agents</Link></p>
          </div>
        </section>
      </div>
    </>
  );
}
