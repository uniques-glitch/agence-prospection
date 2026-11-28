import { existsSync } from "node:fs";

// Charge le fichier .env pour les scripts lancés hors de Next.js.
if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL manquant : copiez .env.example en .env et complétez-le.");
  process.exit(1);
}
