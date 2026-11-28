// Lecture des sites des marques et de l'annuaire officiel des entreprises.
// Aucune adresse n'est devinée : un email n'est retenu que s'il est écrit sur une page du site.

const USER_AGENT = "Mozilla/5.0 (compatible; AgenceProspection/1.0)";
const MAX_PAGE_CHARS = 12_000;

// Pages où l'on trouve le plus souvent un contact ou les mentions légales.
const CONTACT_PATHS = [
  "/pages/contact",
  "/contact",
  "/pages/mentions-legales",
  "/mentions-legales",
  "/pages/a-propos",
  "/pages/notre-histoire",
  "/a-propos",
];

export interface FetchedPage {
  url: string;
  text: string;
}

export function normalizeWebsite(site: string | null | undefined): string | null {
  if (!site) return null;
  let s = site.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

// Transforme le HTML en texte lisible, en gardant les adresses des liens mailto:.
export function htmlToText(html: string): string {
  const mailtos = [...html.matchAll(/href=["']mailto:([^"'?]+)/gi)].map((m) => decodeURIComponent(m[1]));
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|section|article|footer|header|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#64;|&commat;/g, "@")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
  return mailtos.length ? `${text}\nAdresses des liens email : ${mailtos.join(", ")}` : text;
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const IGNORED_EMAIL = /\.(png|jpe?g|gif|webp|svg)$|@(sentry|example|exemple|domain|wixpress)\./i;

export function extractEmails(text: string): string[] {
  const found = (text.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase().replace(/\.$/, ""));
  return [...new Set(found.filter((e) => !IGNORED_EMAIL.test(e)))];
}

// Cherche un SIREN (9 chiffres) écrit près de « SIREN », « SIRET » ou « RCS ».
export function extractSiren(text: string): string | null {
  const m = text.match(/(?:SIREN|SIRET|RCS)[^0-9]{0,40}((?:\d[\s.]?){9})/i);
  if (!m) return null;
  const digits = m[1].replace(/\D/g, "").slice(0, 9);
  return digits.length === 9 ? digits : null;
}

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    if (!type.includes("text/html")) return null;
    const html = (await res.text()).slice(0, 600_000);
    return htmlToText(html).slice(0, MAX_PAGE_CHARS);
  } catch {
    return null;
  }
}

// Lit la page d'accueil et quelques pages de contact du site.
export async function fetchBrandPages(website: string): Promise<FetchedPage[]> {
  const origin = normalizeWebsite(website);
  if (!origin) return [];
  const pages: FetchedPage[] = [];
  const home = await fetchText(origin);
  if (home) pages.push({ url: origin, text: home });
  for (const path of CONTACT_PATHS) {
    if (pages.length >= 4) break;
    const text = await fetchText(origin + path);
    if (text && !pages.some((p) => p.text === text)) pages.push({ url: origin + path, text });
  }
  return pages;
}

export async function siteIsReachable(website: string): Promise<boolean> {
  const origin = normalizeWebsite(website);
  if (!origin) return false;
  return (await fetchText(origin)) !== null;
}

export interface CompanyInfo {
  company: string;
  siren: string;
  city: string | null;
  active: boolean;
  opposition: boolean;
}

interface ApiResult {
  nom_complet?: string;
  siren?: string;
  etat_administratif?: string;
  opposition_diffusion_commerciale?: boolean;
  siege?: { libelle_commune?: string };
}

// Annuaire officiel des entreprises (recherche-entreprises.api.gouv.fr), gratuit et sans clé.
export async function lookupCompany(q: string): Promise<CompanyInfo[]> {
  try {
    const url = `https://recherche-entreprises.api.gouv.fr/search?per_page=5&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return [];
    const json = (await res.json()) as { results?: ApiResult[] };
    return (json.results ?? [])
      .filter((r) => r.siren && r.nom_complet)
      .map((r) => ({
        company: r.nom_complet!,
        siren: r.siren!,
        city: r.siege?.libelle_commune ?? null,
        active: r.etat_administratif === "A",
        opposition: r.opposition_diffusion_commerciale === true,
      }));
  } catch {
    return [];
  }
}

// Petite pause entre deux appels à l'annuaire (limite de 7 appels par seconde).
export const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
