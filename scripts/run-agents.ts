import "./env.ts";
import { pool } from "../src/lib/db.ts";
import { getAgentSettings, isAgentName } from "../src/lib/agents/config.ts";
import { runAgent, runAll } from "../src/lib/agents/run.ts";

// Lance les agents depuis le terminal ou une tâche planifiée AlwaysData.
// Usage : npm run agents:run -- tout        (ou sourcing, enrichissement, redaction, chef)
//         npm run agents:run -- tout --auto (respecte le réglage « lancement automatique »)
const which = process.argv[2] ?? "tout";
const auto = process.argv.includes("--auto");

if (auto && (await getAgentSettings()).agents_auto !== "oui") {
  console.log("Lancement automatique désactivé dans la page Agents.");
} else if (which === "tout") {
  for (const line of await runAll(null)) console.log(line);
} else if (isAgentName(which)) {
  const r = await runAgent(which, null);
  console.log(`${which} : ${r.status}`);
} else {
  console.error("Agent inconnu. Choix : tout, sourcing, enrichissement, redaction, chef");
  process.exitCode = 1;
}
await pool.end();
