import "./env.ts";
import { randomBytes } from "node:crypto";
import { hashPassword } from "../src/lib/password.ts";
import { pool } from "../src/lib/db.ts";

// Crée un compte associé, ou réinitialise son mot de passe s'il existe déjà.
// Usage : npm run user:create -- prenom@exemple.fr "Prénom"
const [email, name] = process.argv.slice(2);
if (!email || !name) {
  console.error('Usage : npm run user:create -- email@exemple.fr "Prénom"');
  process.exit(1);
}
const password = randomBytes(12).toString("base64url");
await pool.query(
  `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3)
   ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
  [email.toLowerCase(), name, await hashPassword(password)],
);
console.log(`Compte prêt pour ${name} <${email}>.`);
console.log(`Mot de passe provisoire (affiché une seule fois) : ${password}`);
await pool.end();
