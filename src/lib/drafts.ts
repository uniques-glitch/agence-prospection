import type { Brand } from "./brands";
import { query } from "./db";
import { ensureSupportToken } from "./letters";
import { getSettings, placeholderValues } from "./settings";
import { fillPlaceholders, templatesForSegment, withoutMissingFirstName } from "./templates";

// Prépare les emails d'une marque à partir des modèles de son segment et de sa langue.
// Les emails déjà écrits ne sont pas écrasés. userId vide = préparé par un agent.
export async function createDraftsForBrand(brand: Brand, userId: number | null): Promise<number> {
  const token = await ensureSupportToken(brand.id);
  const values = placeholderValues(await getSettings(), { ...brand, support_token: token });
  const templates = templatesForSegment(brand.segment, brand.language);
  let created = 0;
  for (const [step, tpl] of Object.entries(templates)) {
    const body = withoutMissingFirstName(tpl.body, brand.contact_first_name);
    const rows = await query(
      `INSERT INTO drafts (brand_id, step, subject, body, updated_by)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT (brand_id, step) DO NOTHING RETURNING id`,
      [brand.id, step, fillPlaceholders(tpl.subject, values), fillPlaceholders(body, values), userId],
    );
    created += rows.length;
  }
  if (brand.status === "a_rediger") {
    await query("UPDATE brands SET status = 'a_valider', updated_at = now() WHERE id = $1", [brand.id]);
  }
  return created;
}
