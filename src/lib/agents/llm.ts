import Anthropic from "@anthropic-ai/sdk";
import { addUsage, type UsageTotals } from "./usage";

// Appel à Claude pour un agent. L'agent rend son résultat en appelant un outil « final »
// dont le schéma est strict : on lit ses arguments et on s'arrête là.

export const AGENT_MODEL = process.env.AGENTS_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Clé API Claude manquante : ajoutez ANTHROPIC_API_KEY dans le fichier .env du serveur.");
  }
  client ??= new Anthropic({ maxRetries: 3, timeout: 5 * 60 * 1000 });
  return client;
}

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export interface FinalTool {
  name: string;
  description: string;
  input_schema: Anthropic.Beta.BetaTool.InputSchema;
}

interface CallOptions {
  system: string;
  prompt: string;
  finalTool: FinalTool;
  usage: UsageTotals;
  effort?: "low" | "medium" | "high";
  webSearch?: number; // nombre maximum de recherches web, 0 = pas de recherche
}

export async function callAgent<T>(opts: CallOptions): Promise<T> {
  const anthropic = getClient();
  const tools: Anthropic.Beta.BetaToolUnion[] = [
    { ...opts.finalTool, strict: true },
  ];
  if (opts.webSearch && opts.webSearch > 0) {
    tools.push({ type: "web_search_20260209", name: "web_search", max_uses: opts.webSearch });
  }
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: opts.prompt }];
  let reminded = false;

  for (let turn = 0; turn < 8; turn++) {
    const response = await anthropic.beta.messages.create({
      model: AGENT_MODEL,
      max_tokens: 16000,
      system: opts.system,
      messages,
      tools,
      output_config: { effort: opts.effort ?? "low" },
      // Si le modèle décline une demande, l'API la relance sur un autre modèle.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    addUsage(opts.usage, response.usage);

    if (response.stop_reason === "refusal") {
      throw new Error("Claude a refusé cette tâche.");
    }
    const final = response.content.find(
      (b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use" && b.name === opts.finalTool.name,
    );
    if (final) {
      if (response.stop_reason === "max_tokens") throw new Error("Réponse de Claude coupée (trop longue).");
      return final.input as T;
    }
    messages.push({ role: "assistant", content: response.content });
    if (response.stop_reason === "pause_turn") continue; // recherche web longue : on laisse Claude continuer
    if (reminded) break;
    reminded = true;
    messages.push({ role: "user", content: `Donne maintenant ton résultat avec l'outil ${opts.finalTool.name}.` });
  }
  throw new Error("Claude n'a pas rendu de résultat.");
}
