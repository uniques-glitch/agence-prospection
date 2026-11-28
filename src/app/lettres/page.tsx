import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/letters";

export const dynamic = "force-dynamic";

export default async function LettersPage() {
  await requireUser();
  const letters = await query<{
    brand_id: number; name: string; country: string; company_name: string; signer_first: string; signer_last: string;
    signer_role: string; signed_at: Date; support_token: string;
  }>(
    `SELECT l.*, b.name, b.country, b.support_token FROM letters l JOIN brands b ON b.id = l.brand_id ORDER BY l.signed_at DESC`,
  );
  return (
    <>
      <h1>Lettres d&apos;intention ({letters.length})</h1>
      <p className="muted">Les lettres signées en ligne par les marques. Chacune s&apos;imprime ou s&apos;enregistre en PDF pour le dossier bancaire.</p>
      {letters.length === 0 ? (
        <p className="card">Aucune lettre signée pour l&apos;instant.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Marque</th><th>Signée par</th><th className="hide-mobile">Date</th><th>Lettre</th></tr>
          </thead>
          <tbody>
            {letters.map((l) => (
              <tr key={l.brand_id}>
                <td><Link href={`/marques/${l.brand_id}`}>{l.name}</Link> <span className="muted">{l.company_name}, {l.country}</span></td>
                <td>{l.signer_first} {l.signer_last}, {l.signer_role}</td>
                <td className="hide-mobile">{formatDate(l.signed_at, "fr")}</td>
                <td><Link href={`/soutien/${l.support_token}/lettre`}>Voir</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
