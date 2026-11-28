import "./env.ts";
import { readFileSync } from "node:fs";
import { pool } from "../src/lib/db.ts";
import { importBrandsCsv } from "../src/lib/import-db.ts";

// Importe la liste des marques depuis le CSV de prospection (même règle que la page « Importer »).
// Usage : npm run marques:import -- pilote-marques-contacts.csv
const file = process.argv[2];
if (!file) {
  console.error("Usage : npm run marques:import -- fichier.csv");
  process.exit(1);
}
const r = await importBrandsCsv(readFileSync(file, "utf8"));
console.log(`${r.created} marques ajoutées, ${r.updated} mises à jour, ${r.skipped} lignes ignorées.`);
await pool.end();
