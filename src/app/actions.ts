"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkCredentials, endOtherSessions, endSession, requireUser, startSession } from "@/lib/auth";
import { hashPassword, passwordProblem } from "@/lib/password";
import { getBrand, getDrafts } from "@/lib/brands";
import { logActivity, query } from "@/lib/db";
import { getSettings, placeholderValues, SETTING_FIELDS } from "@/lib/settings";
import { isBrandStatus, BRAND_STATUSES } from "@/lib/statuses";
import { fillPlaceholders, missingPlaceholders } from "@/lib/templates";
import { createDraftsForBrand } from "@/lib/drafts";
import { ensureSupportToken } from "@/lib/letters";
import { AGENT_SETTINGS, isAgentName, settingNumber } from "@/lib/agents/config";
import { runAll, startAgent } from "@/lib/agents/run";
import { importBrandsCsv } from "@/lib/import-db";
import { domainOf, normalizeName } from "@/lib/agents/context";
import { normalizeWebsite } from "@/lib/agents/web";

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

export interface LoginState {
  error: string | null;
  email: string;
}

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = text(form, "email");
  const user = await checkCredentials(email, String(form.get("password") ?? ""));
  if (!user) {
    return { email, error: "Email ou mot de passe incorrect. Après 5 essais, le compte est bloqué 15 minutes." };
  }
  await startSession(user.id);
  await logActivity(user.id, null, "connexion");
  redirect("/");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}

export async function updateBrandAction(form: FormData) {
  const user = await requireUser();
  const id = Number(form.get("id"));
  const brand = await getBrand(id);
  if (!brand) return;
  const status = text(form, "status");
  const segment = text(form, "segment");
  const language = text(form, "language");
  await query(
    `UPDATE brands SET contact_first_name = $2, detail = $3, email = $4, email_source = $5,
       segment = $6, status = $7, country = $8, language = $9, updated_at = now() WHERE id = $1`,
    [
      id,
      text(form, "contact_first_name") || null,
      text(form, "detail") || null,
      text(form, "email") || null,
      text(form, "email_source") || null,
      ["A", "B", "C"].includes(segment) ? segment : brand.segment,
      isBrandStatus(status) ? status : brand.status,
      text(form, "country") || brand.country,
      language === "en" || language === "fr" ? language : brand.language,
    ],
  );
  const changes = [];
  if (status !== brand.status && isBrandStatus(status)) changes.push(`statut : ${BRAND_STATUSES[status]}`);
  await logActivity(user.id, id, "fiche modifiée", changes.join(", ") || undefined);
  revalidatePath(`/marques/${id}`);
  revalidatePath("/marques");
}

// Prépare les emails de la marque à partir des modèles de son segment.
// Les emails déjà écrits ne sont pas écrasés.
export async function generateDraftsAction(form: FormData) {
  const user = await requireUser();
  const id = Number(form.get("id"));
  const brand = await getBrand(id);
  if (!brand) return;
  await createDraftsForBrand(brand, user.id);
  await logActivity(user.id, id, "emails préparés");
  revalidatePath(`/marques/${id}`);
  revalidatePath("/marques");
}

// Remplit à nouveau les éléments entre accolades avec les infos à jour de la fiche et des réglages.
export async function refillDraftAction(form: FormData) {
  const user = await requireUser();
  const draftId = Number(form.get("draft_id"));
  const rows = await query<{ brand_id: number; subject: string; body: string }>(
    "SELECT brand_id, subject, body FROM drafts WHERE id = $1",
    [draftId],
  );
  const draft = rows[0];
  if (!draft) return;
  const brand = await getBrand(draft.brand_id);
  if (!brand) return;
  const token = await ensureSupportToken(brand.id);
  const values = placeholderValues(await getSettings(), { ...brand, support_token: token });
  await query(
    `UPDATE drafts SET subject = $2, body = $3, status = 'a_valider', validated_by = NULL,
       validated_at = NULL, updated_by = $4, updated_at = now() WHERE id = $1`,
    [draftId, fillPlaceholders(draft.subject, values), fillPlaceholders(draft.body, values), user.id],
  );
  await refreshBrandStatus(draft.brand_id);
  revalidatePath(`/marques/${draft.brand_id}`);
}

export async function saveDraftAction(form: FormData) {
  const user = await requireUser();
  const draftId = Number(form.get("draft_id"));
  const subject = text(form, "subject");
  const body = String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim();
  const rows = await query<{ brand_id: number }>(
    `UPDATE drafts SET subject = $2, body = $3, status = 'a_valider', validated_by = NULL,
       validated_at = NULL, updated_by = $4, updated_at = now() WHERE id = $1 RETURNING brand_id`,
    [draftId, subject, body, user.id],
  );
  const brandId = rows[0]?.brand_id;
  if (!brandId) return;
  await logActivity(user.id, brandId, "email modifié");
  await refreshBrandStatus(brandId);
  revalidatePath(`/marques/${brandId}`);
}

export async function validateDraftAction(form: FormData) {
  const user = await requireUser();
  const draftId = Number(form.get("draft_id"));
  const rows = await query<{ brand_id: number; subject: string; body: string; step: string }>(
    "SELECT brand_id, subject, body, step FROM drafts WHERE id = $1",
    [draftId],
  );
  const draft = rows[0];
  if (!draft) return;
  // Un email avec des éléments entre accolades ne peut pas être validé.
  if (missingPlaceholders(draft.subject + "\n" + draft.body).length > 0) return;
  await query(
    "UPDATE drafts SET status = 'validee', validated_by = $2, validated_at = now() WHERE id = $1",
    [draftId, user.id],
  );
  await logActivity(user.id, draft.brand_id, "email validé", draft.step);
  await refreshBrandStatus(draft.brand_id);
  revalidatePath(`/marques/${draft.brand_id}`);
  revalidatePath("/marques");
}

// Passe la marque en « Prête à envoyer » quand tous ses emails sont validés,
// et la repasse en « À valider » si l'un d'eux a été modifié.
async function refreshBrandStatus(brandId: number) {
  const drafts = await getDrafts(brandId);
  const brand = await getBrand(brandId);
  if (!brand || drafts.length === 0) return;
  const allValid = drafts.every((d) => d.status === "validee");
  if (allValid && brand.status === "a_valider") {
    await query("UPDATE brands SET status = 'prete', updated_at = now() WHERE id = $1", [brandId]);
  } else if (!allValid && brand.status === "prete") {
    await query("UPDATE brands SET status = 'a_valider', updated_at = now() WHERE id = $1", [brandId]);
  }
}

export async function saveSettingsAction(form: FormData) {
  const user = await requireUser();
  for (const field of SETTING_FIELDS) {
    await query(
      `INSERT INTO settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [field.key, text(form, field.key)],
    );
  }
  await logActivity(user.id, null, "réglages modifiés");
  revalidatePath("/parametres");
  revalidatePath("/marques");
}

export interface ImportState {
  message: string | null;
  error: boolean;
}

export async function importCsvAction(_prev: ImportState, form: FormData): Promise<ImportState> {
  const user = await requireUser();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { message: "Choisissez un fichier CSV.", error: true };
  if (file.size > 2 * 1024 * 1024) return { message: "Fichier trop gros (2 Mo au plus).", error: true };
  const content = await file.text();
  const header = content.replace(/^﻿/, "").split(/\r?\n/, 1)[0] ?? "";
  if (!header.split(";").map((h) => h.trim()).includes("Marque")) {
    return {
      message: "Ce fichier n'a pas de colonne « Marque ». Il faut un CSV séparé par des points-virgules, comme la liste pilote.",
      error: true,
    };
  }
  const r = await importBrandsCsv(content);
  await logActivity(user.id, null, "import CSV", `${file.name} : ${r.created} ajoutées, ${r.updated} mises à jour`);
  revalidatePath("/marques");
  return {
    message: `${r.created} marques ajoutées, ${r.updated} mises à jour${r.skipped ? `, ${r.skipped} lignes ignorées (sans nom de marque)` : ""}.`,
    error: false,
  };
}

// Agents : « Lancer maintenant » et réglages.
export async function runAgentAction(form: FormData) {
  const user = await requireUser();
  const agent = text(form, "agent");
  if (agent === "tout") {
    void runAll(user.id).catch((e) => console.error("agents", e));
    await new Promise((r) => setTimeout(r, 400)); // laisse le temps d'enregistrer la première exécution
  } else if (isAgentName(agent)) {
    const started = await startAgent(agent, user.id);
    started.done.catch((e) => console.error("agent", agent, e));
  }
  await logActivity(user.id, null, "agent lancé", agent);
  redirect("/agents");
}

export async function saveAgentSettingsAction(form: FormData) {
  const user = await requireUser();
  for (const key of Object.keys(AGENT_SETTINGS)) {
    let value = text(form, key);
    if (key === "agents_auto") value = value === "oui" ? "oui" : "non";
    else value = String(settingNumber(value, Number(AGENT_SETTINGS[key as keyof typeof AGENT_SETTINGS].default), 1000));
    await query(
      `INSERT INTO settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, value],
    );
  }
  await logActivity(user.id, null, "réglages des agents modifiés");
  revalidatePath("/agents");
}

export interface PasswordState {
  message: string | null;
  error: boolean;
}

export async function changePasswordAction(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (!(await checkCredentials(user.email, current))) {
    return { message: "Mot de passe actuel incorrect. Après 5 essais, le compte est bloqué 15 minutes.", error: true };
  }
  if (next !== confirm) return { message: "Les deux nouveaux mots de passe ne sont pas identiques.", error: true };
  const problem = passwordProblem(next, user.email);
  if (problem) return { message: problem, error: true };
  await query("UPDATE users SET password_hash = $2 WHERE id = $1", [user.id, await hashPassword(next)]);
  await endOtherSessions(user.id);
  await logActivity(user.id, null, "mot de passe changé");
  return { message: "Mot de passe changé. Vos autres connexions (autres appareils) ont été fermées.", error: false };
}

// Ajout d'une marque à la main par un associé.
export interface AddBrandState {
  error: string | null;
  values: Record<string, string>; // ce qui a été saisi, pour ne pas vider le formulaire en cas d'erreur
  attempt: number;
}

const EMAIL_RE = /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/i;

export async function addBrandAction(prev: AddBrandState, form: FormData): Promise<AddBrandState> {
  const user = await requireUser();
  const values = Object.fromEntries(
    ["name", "website", "email", "email_source", "contact_first_name", "segment", "country", "city", "language", "detail", "remark"].map(
      (k) => [k, text(form, k)],
    ),
  );
  const fail = (error: string): AddBrandState => ({ error, values, attempt: prev.attempt + 1 });
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const emailSource = text(form, "email_source");
  const siteInput = text(form, "website");
  const segment = text(form, "segment");
  const language = text(form, "language");
  if (!name) return fail("Indiquez le nom de la marque.");
  if (email && !EMAIL_RE.test(email)) return fail("Cette adresse email ne semble pas valide.");
  if (email && !emailSource) return fail("Indiquez où l'adresse a été trouvée : elle est citée dans le pied de l'email.");
  const site = siteInput ? normalizeWebsite(siteInput) : null;
  const domain = site ? domainOf(site) : null;
  if (siteInput && !domain) return fail("L'adresse du site ne semble pas valide.");

  const existing = await query<{ id: number; name: string; website: string | null }>("SELECT id, name, website FROM brands");
  const key = normalizeName(name);
  const twin = existing.find((b) => normalizeName(b.name) === key || (domain && domainOf(b.website) === domain));
  if (twin) return fail(`Cette marque est déjà dans la liste : ${twin.name}. Complétez plutôt sa fiche (Marques → ${twin.name}).`);

  const rows = await query<{ id: number }>(
    `INSERT INTO brands (name, segment, city, website, email, email_type, email_source, contact_first_name, detail, remark, country, language, source)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'manuel') RETURNING id`,
    [
      name,
      ["A", "B", "C"].includes(segment) ? segment : "A",
      text(form, "city") || null,
      domain,
      email || null,
      email ? (text(form, "contact_first_name") ? "nominative" : "générique") : null,
      emailSource || null,
      text(form, "contact_first_name") || null,
      text(form, "detail") || null,
      text(form, "remark") || null,
      text(form, "country") || "France",
      language === "en" ? "en" : "fr",
    ],
  );
  await logActivity(user.id, rows[0].id, "marque ajoutée à la main", email ? "avec email" : "sans email");
  revalidatePath("/marques");
  redirect(`/marques/${rows[0].id}`);
}
