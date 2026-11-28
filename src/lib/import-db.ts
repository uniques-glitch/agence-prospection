import { csvToObjects } from "./csv";
import { pool } from "./db";
import { brandFromCsvRow } from "./import";

// Importe les marques d'un CSV. Une marque déjà présente (même nom) est mise à jour,
// sans toucher à son segment, son statut, son email ni ses emails préparés.
export async function importBrandsCsv(text: string): Promise<{ created: number; updated: number; skipped: number }> {
  const rows = csvToObjects(text);
  let created = 0;
  let updated = 0;
  let skipped = 0;
  for (const row of rows) {
    const b = brandFromCsvRow(row);
    if (!b) {
      skipped++;
      continue;
    }
    const res = await pool.query<{ inserted: boolean }>(
      `INSERT INTO brands (name, segment, company, siren, city, website, email, email_type, email_source, sirene_opposition, remark)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (name) DO UPDATE SET company = EXCLUDED.company, siren = EXCLUDED.siren,
         city = EXCLUDED.city, website = EXCLUDED.website, email = COALESCE(brands.email, EXCLUDED.email),
         email_type = EXCLUDED.email_type, email_source = COALESCE(brands.email_source, EXCLUDED.email_source),
         sirene_opposition = EXCLUDED.sirene_opposition, remark = EXCLUDED.remark, updated_at = now()
       RETURNING (xmax = 0) AS inserted`,
      [b.name, b.segment, b.company, b.siren, b.city, b.website, b.email, b.emailType, b.emailSource, b.sireneOpposition, b.remark],
    );
    if (res.rows[0]?.inserted) created++;
    else updated++;
  }
  return { created, updated, skipped };
}
