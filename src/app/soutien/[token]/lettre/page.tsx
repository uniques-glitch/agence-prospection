import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { formatDate, getLetter } from "@/lib/letters";
import { langOf, TEXTS } from "../../texts";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function LetterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const rows = await query<{ id: number }>("SELECT id FROM brands WHERE support_token = $1", [token]);
  if (!rows[0]) notFound();
  const letter = await getLetter(rows[0].id);
  if (!letter) notFound();
  const lang = langOf(letter.language);
  const t = TEXTS[lang];
  const signedAt = `${formatDate(letter.signed_at, lang)} ${letter.signed_at.toLocaleTimeString(lang === "en" ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" })}`;
  return (
    <div className="letter">
      <pre className="letter-text">{letter.letter_text}</pre>
      <p className="muted">{t.signedOn(signedAt, `${letter.signer_first} ${letter.signer_last}`, letter.signer_email)}</p>
      <PrintButton label={lang === "en" ? "Print or save as PDF" : "Imprimer ou enregistrer en PDF"} />
    </div>
  );
}
