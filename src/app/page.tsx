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
      ? "SELECT * FROM brands WHERE status = $1 ORDER BY segment, name"
      : "SELECT * FROM brands ORDER BY segment, name",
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
        <Link href="/" className={!filter ? "on" : ""}>Toutes ({total})</Link>
        {Object.entries(BRAND_STATUSES)
          .filter(([key]) => countOf(key) > 0)
          .map(([key, label]) => (
            <Link key={key} href={`/?statut=${key}`} className={filter === key ? "on" : ""}>
              {label} ({countOf(key)})
            </Link>
          ))}
      </nav>
      {brands.length === 0 ? (
        <p className="card">
          Aucune marque. Importez la liste avec <code>npm run marques:import -- fichier.csv</code>.
        </p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Marque</th>
              <th>Segment</th>
              <th className="hide-mobile">Ville</th>
              <th className="hide-mobile">Email</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {brands.map((b) => (
              <tr key={b.id}>
                <td>
                  <Link href={`/marques/${b.id}`}>{b.name}</Link>{" "}
                  {hasSireneOpposition(b) && <span className="badge warn">Opposition SIRENE</span>}
                </td>
                <td>{b.segment}</td>
                <td className="hide-mobile">{b.city ?? ""}</td>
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
