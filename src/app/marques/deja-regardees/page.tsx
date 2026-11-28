import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

const OUTCOMES: Record<string, string> = {
  deja_liste: "Déjà dans la liste",
  site_injoignable: "Site injoignable",
  site_absent: "Pas de site",
};

export default async function SeenBrandsPage() {
  await requireUser();
  const rows = await query<{
    id: number; name: string; domain: string | null; country: string | null; outcome: string;
    note: string | null; times_seen: number; last_seen_at: Date;
  }>("SELECT * FROM sourcing_seen WHERE outcome <> 'ajoutee' ORDER BY last_seen_at DESC LIMIT 500");
  return (
    <>
      <p><Link href="/marques">← Marques</Link></p>
      <h1>Déjà regardées par le sourcing ({rows.length})</h1>
      <p className="muted">
        Marques que l&apos;agent Sourcing a proposées sans les ajouter. Elles ne lui sont plus reproposées, comme les marques déjà
        dans la liste.
      </p>
      {rows.length === 0 ? (
        <p className="card">Aucune pour l&apos;instant.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Marque</th><th>Raison</th><th className="hide-mobile">Pays</th><th className="hide-mobile">Vue</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.domain ? <a href={`https://${r.domain}`} target="_blank" rel="noopener noreferrer">{r.name}</a> : r.name}
                  {r.note && <div className="muted">{r.note}</div>}
                </td>
                <td>{OUTCOMES[r.outcome] ?? r.outcome}</td>
                <td className="hide-mobile">{r.country ?? ""}</td>
                <td className="hide-mobile">{r.times_seen} fois</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
