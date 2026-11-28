import { logActivity, query } from "../db";
import { getAgentSettings, settingNumber } from "./config";
import { domainOf, normalizeName, STYLE_RULES, type AgentContext, type AgentResult } from "./context";
import { callAgent } from "./llm";
import { lookupCompany, normalizeWebsite, pause, siteIsReachable } from "./web";

interface Proposal {
  nom: string;
  site: string;
  pays: string;
  ville: string;
  langue: "fr" | "en";
  segment: "A" | "B" | "C";
  pourquoi: string;
}

const TOOL = {
  name: "proposer_marques",
  description: "Rend la liste des marques trouvées, vérifiées par la recherche web.",
  input_schema: {
    type: "object" as const,
    properties: {
      marques: {
        type: "array",
        items: {
          type: "object",
          properties: {
            nom: { type: "string", description: "Nom de la marque tel qu'elle l'écrit." },
            site: { type: "string", description: "Adresse du site officiel de la marque (pas une boutique revendeuse)." },
            pays: { type: "string", description: "Pays de la marque, en français (France, Italie, Royaume-Uni...)." },
            ville: { type: "string", description: "Ville de la marque, ou chaîne vide si inconnue." },
            langue: { type: "string", enum: ["fr", "en"], description: "fr pour une marque francophone, en sinon." },
            segment: {
              type: "string",
              enum: ["A", "B", "C"],
              description: "A : créateur ou jeune marque. B : marque établie. C : grande maison.",
            },
            pourquoi: { type: "string", description: "Une phrase : ce qui rend la marque intéressante pour une app de shopping en photos et vidéos." },
          },
          required: ["nom", "site", "pays", "ville", "langue", "segment", "pourquoi"],
          additionalProperties: false,
        },
      },
    },
    required: ["marques"],
    additionalProperties: false,
  },
};

export async function runSourcing(ctx: AgentContext): Promise<AgentResult> {
  const settings = await getAgentSettings();
  const wanted = Math.round(settingNumber(settings.sourcing_per_run, 10, 30));
  if (wanted === 0) return { items: 0, summary: "Réglé sur 0 marque par passage : rien à faire." };

  const existing = await query<{ name: string; website: string | null }>("SELECT name, website FROM brands");
  const seen = await query<{ name: string; name_key: string; domain: string | null }>(
    "SELECT name, name_key, domain FROM sourcing_seen WHERE outcome <> 'ajoutee'",
  );
  const names = new Set(existing.map((b) => normalizeName(b.name)));
  const domains = new Set(existing.map((b) => domainOf(b.website)).filter(Boolean));
  const seenKeys = new Set(seen.map((s) => s.name_key));
  const seenDomains = new Set(seen.map((s) => s.domain).filter(Boolean));
  const excluded = [...existing.map((b) => b.name), ...seen.map((s) => s.name)];

  const result = await callAgent<{ marques: Proposal[] }>({
    system: `Tu es l'agent Sourcing d'une petite équipe qui prépare le lancement d'une application de shopping en photos et en vidéos, au style sobre et haut de gamme. Tu cherches des marques de prêt-à-porter qui pourraient soutenir le projet. ${STYLE_RULES}`,
    prompt: `Trouve ${wanted} marques de prêt-à-porter réelles et actives, avec un site officiel où elles vendent leurs vêtements.
Mélange des marques françaises et internationales, surtout des créateurs et jeunes marques (segment A) et des marques établies (segment B). Évite les grandes maisons de luxe et les enseignes de grande distribution.
Bonnes sources : listes d'exposants des salons (Who's Next, Première Classe, Man/Woman, Pitti Uomo, CIFF Copenhague, Tranoï), showrooms de créateurs, sélections des concept stores. Évite les pays où l'email de prospection non sollicité est très encadré (Allemagne, Autriche).
Vérifie chaque marque et son site avec la recherche web. Ne propose aucune marque que tu n'as pas vue en ligne.

Ces marques ont déjà été regardées, ne les propose pas :
${excluded.join(", ") || "(aucune)"}

Rends le résultat avec l'outil proposer_marques.`,
    finalTool: TOOL,
    usage: ctx.usage,
    effort: "medium",
    webSearch: Math.min(wanted * 2, 20),
  });

  let added = 0;
  const skipped: string[] = [];
  for (const p of result.marques) {
    const site = normalizeWebsite(p.site);
    const domain = domainOf(site);
    const key = normalizeName(p.nom);
    if (!key) continue;
    if (!site || !domain) {
      await markSeen(p, key, null, "site_absent");
      skipped.push(`${p.nom} (pas de site)`);
      continue;
    }
    if (names.has(key) || domains.has(domain) || seenKeys.has(key) || seenDomains.has(domain)) {
      await markSeen(p, key, domain, "deja_liste");
      skipped.push(`${p.nom} (déjà regardée)`);
      continue;
    }
    if (!(await siteIsReachable(site))) {
      await markSeen(p, key, domain, "site_injoignable");
      seenKeys.add(key);
      seenDomains.add(domain);
      skipped.push(`${p.nom} (site injoignable)`);
      continue;
    }
    let company: string | null = null;
    let siren: string | null = null;
    let city: string | null = p.ville || null;
    let opposition: string | null = null;
    let remark = p.pourquoi;
    if (p.pays.toLowerCase() === "france") {
      await pause(200);
      const found = (await lookupCompany(p.nom)).find((c) => c.active && normalizeName(c.company).includes(key));
      if (found) {
        company = found.company;
        siren = found.siren;
        city = city ?? found.city;
        opposition = found.opposition ? "Oui" : "Non";
      } else {
        remark += " Société non trouvée dans l'annuaire : à vérifier.";
      }
    }
    await query(
      `INSERT INTO brands (name, segment, company, siren, city, website, sirene_opposition, remark, country, language, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'agent') ON CONFLICT (name) DO NOTHING`,
      [p.nom.trim(), p.segment, company, siren, city, domain, opposition, remark, p.pays || "?", p.langue === "fr" ? "fr" : "en"],
    );
    await markSeen(p, key, domain, "ajoutee");
    names.add(key);
    domains.add(domain);
    added++;
    const rows = await query<{ id: number }>("SELECT id FROM brands WHERE name = $1", [p.nom.trim()]);
    if (rows[0]) await logActivity(null, rows[0].id, "agent Sourcing : marque ajoutée", p.pays);
  }
  const summary =
    `${added} marque${added > 1 ? "s" : ""} ajoutée${added > 1 ? "s" : ""} sur ${result.marques.length} proposée${result.marques.length > 1 ? "s" : ""}.` +
    (skipped.length ? ` Écartées : ${skipped.join(", ")}.` : "");
  return { items: added, summary };
}

// Garde une trace de chaque marque proposée, pour ne plus la reproposer au passage suivant.
// Une marque déjà notée garde son premier résultat (ajoutée, site injoignable...) : seul le compteur avance.
async function markSeen(p: Proposal, key: string, domain: string | null, outcome: string) {
  await query(
    `INSERT INTO sourcing_seen (name, name_key, domain, country, outcome, note)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (name_key) DO UPDATE SET times_seen = sourcing_seen.times_seen + 1, last_seen_at = now()`,
    [p.nom.trim(), key, domain, p.pays || null, outcome, p.pourquoi || null],
  );
}
