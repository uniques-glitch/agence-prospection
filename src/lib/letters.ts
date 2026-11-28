import { randomBytes } from "node:crypto";
import { query } from "./db";

// Lettre d'intention signée en ligne. Texte repris du modèle validé dans le document des emails.

export interface LetterFields {
  company: string;
  firstName: string;
  lastName: string;
  role: string;
  city: string;
  appName: string;
  holders: string;
  date: string;
}

export function letterText(lang: string, f: LetterFields): string {
  if (lang === "en") {
    return `Subject: letter of intent, support for the ${f.appName} project

${f.company}, represented by ${f.firstName} ${f.lastName}, ${f.role}, declares that it has learned about the ${f.appName} project, an app for selling clothing through photos and videos, led by ${f.holders}.

We are interested in this app and are considering presenting and selling our products on it from its launch, subject to the commercial terms that will be offered to us.

This letter expresses our interest in the project. It is neither a purchase commitment, nor a payment commitment, nor a contract.

${f.city}, ${f.date}
${f.firstName} ${f.lastName}, ${f.role}`;
  }
  return `Objet : lettre d'intention, soutien au projet ${f.appName}

${f.company}, représentée par ${f.firstName} ${f.lastName}, ${f.role}, déclare avoir pris connaissance du projet ${f.appName}, application de vente de vêtements par photos et vidéos portée par ${f.holders}.

Nous nous intéressons à cette application et envisageons d'y présenter et d'y vendre nos produits dès son lancement, sous réserve des conditions commerciales qui nous seront proposées.

Cette lettre exprime notre intérêt pour le projet. Elle ne constitue ni un engagement d'achat, ni un engagement de paiement, ni un contrat.

Fait à ${f.city}, le ${f.date}
${f.firstName} ${f.lastName}, ${f.role}`;
}

export function formatDate(d: Date, lang: string): string {
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });
}

// Donne le lien personnel d'une marque, en le créant au besoin.
export async function ensureSupportToken(brandId: number): Promise<string> {
  const rows = await query<{ support_token: string | null }>("SELECT support_token FROM brands WHERE id = $1", [brandId]);
  if (rows[0]?.support_token) return rows[0].support_token;
  const token = randomBytes(18).toString("base64url");
  await query("UPDATE brands SET support_token = $2 WHERE id = $1 AND support_token IS NULL", [brandId, token]);
  const again = await query<{ support_token: string }>("SELECT support_token FROM brands WHERE id = $1", [brandId]);
  return again[0].support_token;
}

export function supportLink(baseUrl: string, token: string): string | null {
  const base = baseUrl.trim().replace(/\/+$/, "");
  if (!/^https?:\/\//.test(base)) return null;
  return `${base}/soutien/${token}`;
}

export interface Letter {
  id: number;
  brand_id: number;
  company_name: string;
  signer_first: string;
  signer_last: string;
  signer_role: string;
  signer_email: string;
  city: string;
  language: string;
  letter_text: string;
  signed_at: Date;
}

export async function getLetter(brandId: number): Promise<Letter | null> {
  const rows = await query<Letter>("SELECT * FROM letters WHERE brand_id = $1", [brandId]);
  return rows[0] ?? null;
}

// Lien d'une vidéo YouTube ou Vimeo, transformé pour l'intégrer à la page. null sinon.
export function videoEmbed(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?dnt=1`;
  return null;
}
