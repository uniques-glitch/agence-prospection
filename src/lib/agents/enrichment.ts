import type { Brand } from "../brands";
import { logActivity, query } from "../db";
import { getAgentSettings, settingNumber } from "./config";
import { domainOf, STYLE_RULES, type AgentContext, type AgentResult } from "./context";
import { callAgent, ClaudeUnavailableError } from "./llm";
import { extractEmails, extractSiren, fetchBrandPages, lookupCompany, type FetchedPage } from "./web";

interface Fiche {
  email: string;
  type_email: "nominatif" | "générique" | "";
  prenom: string;
  detail: string;
  note: string;
  score: number;
  raison_score: string;
}

const TOOL = {
  name: "enregistrer_fiche",
  description: "Enregistre ce qui a été trouvé sur le site de la marque.",
  input_schema: {
    type: "object" as const,
    properties: {
      email: {
        type: "string",
        description: "Une adresse prise dans la liste des adresses trouvées, ou chaîne vide. Jamais une adresse absente de la liste.",
      },
      type_email: { type: "string", enum: ["nominatif", "générique", ""] },
      prenom: {
        type: "string",
        description: "Prénom de la personne à qui écrire, seulement s'il est écrit sur le site (fondatrice, créateur...). Sinon chaîne vide.",
      },
      detail: {
        type: "string",
        description: "Détail précis et vérifiable sur la marque, cité dans l'email.",
      },
      note: { type: "string", description: "Une phrase pour l'équipe : ce qui a été trouvé ou ce qui manque." },
      score: {
        type: "integer",
        enum: [1, 2, 3, 4, 5],
        description: "Chances que la marque réponde et soutienne le projet, de 1 (faibles) à 5 (fortes).",
      },
      raison_score: { type: "string", description: "Quelques mots qui justifient la note." },
    },
    required: ["email", "type_email", "prenom", "detail", "note", "score", "raison_score"],
    additionalProperties: false,
  },
};

function pagesForPrompt(pages: FetchedPage[]): string {
  let budget = 30_000;
  const parts: string[] = [];
  for (const p of pages) {
    const text = p.text.slice(0, Math.max(0, budget));
    budget -= text.length;
    parts.push(`--- Page ${p.url} ---\n${text}`);
    if (budget <= 0) break;
  }
  return parts.join("\n\n");
}

export async function enrichBrand(brand: Brand, ctx: AgentContext): Promise<string> {
  const pages = brand.website ? await fetchBrandPages(brand.website) : [];
  if (pages.length === 0) {
    await query("UPDATE brands SET enriched_at = now(), agent_note = $2 WHERE id = $1", [
      brand.id,
      "Site illisible ou injoignable : fiche à compléter à la main.",
    ]);
    return "site illisible";
  }
  const allText = pages.map((p) => p.text).join("\n");
  const emails = extractEmails(allText);
  const lang = brand.language === "en" ? "anglais" : "français";
  const intro = brand.language === "en" ? "« I came across … » et « for example … »" : "« J'ai vu … » et « par exemple … »";

  const fiche = await callAgent<Fiche>({
    system: `Tu es l'agent Enrichissement. Tu lis le site d'une marque de prêt-à-porter pour préparer un email qui lui demande de soutenir un projet d'application de shopping. ${STYLE_RULES}`,
    prompt: `Marque : ${brand.name}
Adresses email trouvées sur le site : ${emails.length ? emails.join(", ") : "aucune"}

1. Email : choisis l'adresse la plus adaptée pour parler d'un partenariat (presse, partenariats, contact général, ou l'adresse nominative d'une fondatrice). Évite les adresses de commandes, retours ou service client si une autre existe. Si aucune adresse n'est dans la liste, rends une chaîne vide.
2. Prénom : seulement s'il est écrit sur le site et que la personne dirige la marque.
3. Détail : en ${lang}, un groupe nominal court qui suit naturellement ${intro} et qui cite quelque chose de concret vu sur le site (une pièce, une collection, une matière, une façon de fabriquer). Exemple : « votre veste Margot en lin lavé ». Pas de compliment vague.
4. Note de 1 à 5 les chances que la marque réponde et accepte de soutenir une application de shopping en photos et vidéos. Plus haut : marque indépendante ou jeune, beaux visuels, boutique en ligne active, nouveautés récentes, adresse nominative de la fondatrice. Plus bas : grande enseigne, site peu soigné ou à l'abandon, seulement une adresse de service client.

Pages du site :
${pagesForPrompt(pages)}

Rends le résultat avec l'outil enregistrer_fiche.`,
    finalTool: TOOL,
    usage: ctx.usage,
    effort: "low",
  });

  // Garde-fous : l'adresse doit être écrite sur le site, le prénom aussi.
  const email = fiche.email && emails.includes(fiche.email.toLowerCase()) ? fiche.email.toLowerCase() : null;
  const firstName = fiche.prenom && allText.includes(fiche.prenom) ? fiche.prenom : null;
  const detail = fiche.detail.trim() || null;
  const notes = [fiche.note.trim()];
  if (fiche.email && !email) notes.push(`Adresse ${fiche.email} écartée : pas écrite sur le site.`);

  // Société : SIREN des mentions légales, vérifié dans l'annuaire officiel (marques françaises).
  let company: string | null = null;
  let siren: string | null = null;
  let opposition: string | null = null;
  const sirenOnSite = brand.country.toLowerCase() === "france" && !brand.siren ? extractSiren(allText) : null;
  if (sirenOnSite) {
    const found = (await lookupCompany(sirenOnSite)).find((c) => c.siren === sirenOnSite);
    if (found) {
      company = found.company;
      siren = found.siren;
      opposition = found.opposition ? "Oui" : "Non";
    }
  }

  await query(
    `UPDATE brands SET
       email = COALESCE(email, $2),
       email_type = CASE WHEN email IS NULL AND $2::text IS NOT NULL THEN $3 ELSE email_type END,
       email_source = CASE WHEN email IS NULL AND $2::text IS NOT NULL THEN $4 ELSE email_source END,
       contact_first_name = COALESCE(contact_first_name, $5),
       detail = COALESCE(detail, $6),
       company = COALESCE(company, $7), siren = COALESCE(siren, $8),
       sirene_opposition = COALESCE(sirene_opposition, $9),
       score = $11, score_reason = $12,
       enriched_at = now(), agent_note = $10, updated_at = now()
     WHERE id = $1`,
    [
      brand.id,
      email,
      fiche.type_email || null,
      `le site ${domainOf(brand.website)}`,
      firstName,
      detail,
      company,
      siren,
      opposition,
      notes.filter(Boolean).join(" "),
      Math.min(5, Math.max(1, Math.round(fiche.score))) || null,
      fiche.raison_score.trim() || null,
    ],
  );
  const found = [email && !brand.email && "email", firstName && "prénom", detail && "détail", siren && "SIREN"].filter(Boolean);
  await logActivity(null, brand.id, "agent Enrichissement : site lu", found.length ? `trouvé : ${found.join(", ")}` : "rien de nouveau");
  return found.length ? found.join(", ") : "rien";
}

export async function runEnrichment(ctx: AgentContext): Promise<AgentResult> {
  const settings = await getAgentSettings();
  const limit = Math.round(settingNumber(settings.enrich_per_run, 15, 50));
  const brands = await query<Brand>(
    `SELECT * FROM brands
     WHERE website IS NOT NULL AND enriched_at IS NULL AND status IN ('a_enrichir', 'a_rediger')
       AND (email IS NULL OR detail IS NULL OR contact_first_name IS NULL)
     ORDER BY (email IS NULL) DESC, created_at LIMIT $1`,
    [limit],
  );
  let done = 0;
  let withEmail = 0;
  const errors: string[] = [];
  for (const b of brands) {
    if (ctx.budgetLeftUsd() <= 0) {
      errors.push("plafond mensuel atteint, arrêt");
      break;
    }
    try {
      const r = await enrichBrand(b, ctx);
      done++;
      if (r.includes("email")) withEmail++;
    } catch (e) {
      // Plafond, clé ou crédit : inutile d'essayer les marques suivantes.
      if (e instanceof ClaudeUnavailableError) throw e;
      errors.push(`${b.name} : ${(e as Error).message}`);
    }
  }
  if (brands.length === 0) return { items: 0, summary: "Aucune marque à compléter." };
  return {
    items: done,
    summary: `${done} site${done > 1 ? "s" : ""} lu${done > 1 ? "s" : ""}, ${withEmail} nouvel${withEmail > 1 ? "les" : "le"} adresse${withEmail > 1 ? "s" : ""} trouvée${withEmail > 1 ? "s" : ""}.${errors.length ? " Problèmes : " + errors.join(" ; ") : ""}`,
  };
}
