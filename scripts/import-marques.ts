import "./env.ts";
import { readFileSync } from "node:fs";
import { pool } from "../src/lib/db.ts";
import { brandFromCsvRow } from "../src/lib/import.ts";
import { csvToObjects } from "../src/lib/csv.ts";

// Importe la liste des marques depuis le CSV de prospection.
// Une marque déjà présente (même nom) est mise à jour, sans toucher à son statut ni à ses emails.
// Usage : npm run marques:import -- pilote-marques-contacts.csv
const file = process.argv[2];
if (!file) {
  console.error("Usage : npm run marques:import -- fichier.csv");
  process.exit(1);
}
const rows = csvToObjects(readFileSync(file, "utf8"));
let count = 0;
for (const row of rows) {
  const b = brandFromCsvRow(row);
  if (!b) continue;
  await pool.query(
    `INSERT INTO brands (name, segment, company, siren, city, website, email, email_type, email_source, sirene_opposition, remark)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     ON CONFLICT (name) DO UPDATE SET segment = EXCLUDED.segment, company = EXCLUDED.company, siren = EXCLUDED.siren,
       city = EXCLUDED.city, website = EXCLUDED.website, email = COALESCE(brands.email, EXCLUDED.email),
       email_type = EXCLUDED.email_type, email_source = COALESCE(brands.email_source, EXCLUDED.email_source),
       sirene_opposition = EXCLUDED.sirene_opposition, remark = EXCLUDED.remark, updated_at = now()`,
    [b.name, b.segment, b.company, b.siren, b.city, b.website, b.email, b.emailType, b.emailSource, b.sireneOpposition, b.remark],
  );
  count++;
}
console.log(`${count} marques importées ou mises à jour.`);
await pool.end();
