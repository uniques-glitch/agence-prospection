import { getDrafts, type Brand } from "../brands";
import { logActivity, query } from "../db";
import { createDraftsForBrand } from "../drafts";
import { missingPlaceholders } from "../templates";
import { getAgentSettings, settingNumber } from "./config";
import { STYLE_RULES, type AgentContext, type AgentResult } from "./context";
import { callAgent, ClaudeUnavailableError } from "./llm";

interface Relu {
  emails: { etape: string; objet: string; texte: string }[];
}

const TOOL = {
  name: "emails_relus",
  description: "Rend les emails relus et corrigés.",
  input_schema: {
    type: "object" as const,
    properties: {
      emails: {
        type: "array",
        items: {
          type: "object",
          properties: {
            etape: { type: "string" },
            objet: { type: "string" },
            texte: { type: "string" },
          },
          required: ["etape", "objet", "texte"],
          additionalProperties: false,
        },
      },
    },
    required: ["emails"],
    additionalProperties: false,
  },
};

// La relecture ne doit ni retirer ni ajouter d'élément entre accolades, ni réécrire tout le texte.
export function acceptRevision(before: string, after: string): boolean {
  const a = missingPlaceholders(before).sort().join("|");
  const b = missingPlaceholders(after).sort().join("|");
  if (a !== b) return false;
  const ratio = after.length / Math.max(1, before.length);
  return ratio > 0.75 && ratio < 1.3;
}

async function reviewDrafts(brand: Brand, ctx: AgentContext): Promise<number> {
  const drafts = (await getDrafts(brand.id)).filter((d) => d.status === "a_valider" && d.updated_by === null);
  if (drafts.length === 0) return 0;
  const lang = brand.language === "en" ? "anglais" : "français";
  const result = await callAgent<Relu>({
    system: `Tu es l'agent Rédaction. Tu relis des emails déjà écrits qui demandent à une marque de soutenir un projet par une lettre d'intention sans engagement. ${STYLE_RULES}`,
    prompt: `Relis ces emails en ${lang} pour la marque ${brand.name}.
Corrige seulement ce qui accroche : accord, tournure maladroite autour du détail cité, répétition. Garde le sens, la longueur, la signature et chaque élément entre accolades exactement tel quel (par exemple {App}). N'ajoute aucune promesse, aucun chiffre, aucun compliment.

${drafts.map((d) => `=== Étape : ${d.step} ===\nObjet : ${d.subject}\n\n${d.body}`).join("\n\n")}

Rends tous les emails avec l'outil emails_relus, avec la même étape.`,
    finalTool: TOOL,
    usage: ctx.usage,
    effort: "low",
  });
  let changed = 0;
  for (const d of drafts) {
    const r = result.emails.find((e) => e.etape === d.step);
    if (!r) continue;
    const subject = r.objet.trim();
    const body = r.texte.replace(/\r\n/g, "\n").trim();
    if (!acceptRevision(d.subject + "\n" + d.body, subject + "\n" + body)) continue;
    if (subject === d.subject && body === d.body) continue;
    await query("UPDATE drafts SET subject = $2, body = $3, updated_at = now() WHERE id = $1 AND status = 'a_valider'", [
      d.id,
      subject,
      body,
    ]);
    changed++;
  }
  return changed;
}

export async function runRedaction(ctx: AgentContext): Promise<AgentResult> {
  const settings = await getAgentSettings();
  const limit = Math.round(settingNumber(settings.redaction_per_run, 15, 50));
  // Marques complètes, sans opposition SIRENE (la décision sur ces marques revient aux associés).
  const brands = await query<Brand>(
    `SELECT * FROM brands
     WHERE status = 'a_rediger' AND email IS NOT NULL AND detail IS NOT NULL
       AND coalesce(lower(sirene_opposition), '') NOT LIKE 'oui%'
     ORDER BY score DESC NULLS LAST, created_at LIMIT $1`,
    [limit],
  );
  if (brands.length === 0) return { items: 0, summary: "Aucune marque prête à rédiger (il faut un email et un détail)." };
  let done = 0;
  let revised = 0;
  const errors: string[] = [];
  for (const b of brands) {
    if (ctx.budgetLeftUsd() <= 0) {
      errors.push("plafond mensuel atteint, arrêt");
      break;
    }
    try {
      await createDraftsForBrand(b, null);
      revised += await reviewDrafts(b, ctx);
      await logActivity(null, b.id, "agent Rédaction : emails préparés", "à valider");
      done++;
    } catch (e) {
      // Plafond, clé ou crédit : inutile d'essayer les marques suivantes.
      if (e instanceof ClaudeUnavailableError) throw e;
      errors.push(`${b.name} : ${(e as Error).message}`);
    }
  }
  return {
    items: done,
    summary: `Emails préparés pour ${done} marque${done > 1 ? "s" : ""}, ${revised} email${revised > 1 ? "s" : ""} retouché${revised > 1 ? "s" : ""} à la relecture. Ils attendent la validation d'un associé.${errors.length ? " Problèmes : " + errors.join(" ; ") : ""}`,
  };
}
