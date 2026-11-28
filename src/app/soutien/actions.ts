"use server";

import { headers } from "next/headers";
import { logActivity, query } from "@/lib/db";
import { formatDate, letterText } from "@/lib/letters";
import { getSettings } from "@/lib/settings";
import { langOf, TEXTS } from "./texts";

export interface SignState {
  error: string | null;
  done: boolean;
}

const field = (form: FormData, key: string) => String(form.get(key) ?? "").trim().slice(0, 200);

// Page publique : pas de connexion. Le lien personnel de la marque sert de clé.
export async function signLetterAction(_prev: SignState, form: FormData): Promise<SignState> {
  const token = field(form, "token");
  const rows = await query<{ id: number; name: string; language: string; status: string }>(
    "SELECT id, name, language, status FROM brands WHERE support_token = $1",
    [token],
  );
  const brand = rows[0];
  if (!token || !brand) return { error: TEXTS.fr.errors.unknown, done: false };
  const t = TEXTS[langOf(brand.language)];

  const f = {
    company: field(form, "company"),
    firstName: field(form, "first_name"),
    lastName: field(form, "last_name"),
    role: field(form, "role"),
    email: field(form, "email").toLowerCase(),
    city: field(form, "city"),
  };
  if (Object.values(f).some((v) => !v)) return { error: t.errors.missing, done: false };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) return { error: t.errors.email, done: false };
  if (form.get("consent") !== "oui") return { error: t.errors.consent, done: false };

  const settings = await getSettings();
  const lang = langOf(brand.language);
  const text = letterText(lang, {
    ...f,
    appName: settings.app_name || "{App}",
    holders: settings.porteurs_projet || "{Porteurs du projet}",
    date: formatDate(new Date(), lang),
  });
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  const inserted = await query(
    `INSERT INTO letters (brand_id, company_name, signer_first, signer_last, signer_role, signer_email, city, language, letter_text, ip, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT (brand_id) DO NOTHING RETURNING id`,
    [brand.id, f.company, f.firstName, f.lastName, f.role, f.email, f.city, lang, text, ip, (h.get("user-agent") ?? "").slice(0, 300)],
  );
  if (inserted.length > 0) {
    await query("UPDATE brands SET status = 'lettre_recue', updated_at = now() WHERE id = $1", [brand.id]);
    await logActivity(null, brand.id, "lettre signée en ligne", `${f.firstName} ${f.lastName}, ${f.role}`);
  }
  return { error: null, done: true };
}
