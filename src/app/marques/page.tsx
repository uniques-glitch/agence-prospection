import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { hasSireneOpposition, type Brand } from "@/lib/brands";
import { query } from "@/lib/db";
import { getSettings, missingSettings } from "@/lib/settings";
import { BRAND_STATUSES, isBrandStatus } from "@/lib/statuses";

export const dynamic = "force-dynamic";

export default async function BrandsPage({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  await requireUser();
  const { statut } = await searchParams;
  const filter = statut && isBrandStatus(statut) ? statut : null;
  const brands = await query<Brand>(
    filter
      ? "SELECT * FROM brands WHERE status = $1 ORDER BY score DESC NULLS LAST, segment, name"
      : "SELECT * FROM brands ORDER BY score DESC NULLS LAST, segment, name",
    filter ? [filter] : [],
  );
  const counts = await query<{ status: string; n: string }>(
    "SELECT status, count(*) AS n FROM brands GROUP BY status",
  );
  const countOf = (s: string) => Number(counts.find((c) => c.status === s)?.n ?? 0);
  const total = counts.reduce((sum, c) => sum + Number(c.n), 0);
  const missing = missingSettings(await getSettings());

  return (
    <>
      <h1>Marques ({total})</h1>
      {missing.length > 0 && (
        <p className="notice">
          L'envoi est bloqué tant que ces réglages manquent : {missing.join(", ")}.{" "}
          <Link href="/parametres">Compléter les réglages</Link>
        </p>
      )}
      <nav className="filters" aria-label="Filtrer par statut">
        <Link href="/marques" className={!filter ? "on" : ""}>Toutes ({total})</Link>
        {Object.entries(BRAND_STATUSES)
          .filter(([key]) => countOf(key) > 0)
          .map(([key, label]) => (
            <Link key={key} href={`/marques?statut=${key}`} className={filter === key ? "on" : ""}>
              {label} ({countOf(key)})
            </Link>
          ))}
      </nav>
      {brands.length === 0 ? (
        <p className="card">
          Aucune marque pour l&apos;instant. <Link href="/import">Importer un fichier CSV</Link>
        </p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Marque</th>
              <th>Segment</th>
              <th title="Chances de réponse, notées par l'agent Enrichissement">Note</th>
              <th className="hide-mobile">Ville, pays</th>
              <th className="hide-mobile">Email</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => (
              <tr key={b.id}>
                <td>
                  <Link href={`/marques/${b.id}`}>{b.name}</Link>{" "}
                  {hasSireneOpposition(b) && <span className="badge warn">Opposition SIRENE</span>}{" "}
                  {b.source === "agent" && <span className="badge">Trouvée par un agent</span>}
                </td>
                <td>{b.segment}</td>
                <td title={b.score_reason ?? ""}>{b.score !== null ? "★".repeat(b.score) : <span className="muted">-</span>}</td>
                <td className="hide-mobile">{[b.city, b.country !== "France" ? b.country : null].filter(Boolean).join(", ")}</td>
                <td className="hide-mobile">{b.email ?? <span className="muted">aucun</span>}</td>
                <td>
                  <span className="badge">{isBrandStatus(b.status) ? BRAND_STATUSES[b.status] : b.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
