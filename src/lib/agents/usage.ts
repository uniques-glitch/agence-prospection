// Compte les jetons et le coût des appels à Claude pendant une exécution d'agent.

// Tarifs de Claude Opus 5.5 en dollars (novembre 2026) : 4 $ par million de jetons lus,
// 20 $ par million de jetons écrits, 0,20 $ en lecture de cache, 10 $ pour 1 000 recherches web.
// Si un autre modèle répond (repli automatique, rare), le coût réel peut différer un peu.
const PRICE = {
  input: 4 / 1_000_000,
  cacheWrite: 5 / 1_000_000,
  cacheRead: 0.2 / 1_000_000,
  output: 20 / 1_000_000,
  webSearch: 10 / 1000,
};

export interface UsageTotals {
  inputTokens: number;
  outputTokens: number;
  webSearches: number;
  costUsd: number;
}

export interface ApiUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  server_tool_use?: { web_search_requests?: number | null } | null;
}

export function emptyUsage(): UsageTotals {
  return { inputTokens: 0, outputTokens: 0, webSearches: 0, costUsd: 0 };
}

export function addUsage(totals: UsageTotals, u: ApiUsage): void {
  const cacheWrite = u.cache_creation_input_tokens ?? 0;
  const cacheRead = u.cache_read_input_tokens ?? 0;
  const searches = u.server_tool_use?.web_search_requests ?? 0;
  totals.inputTokens += u.input_tokens + cacheWrite + cacheRead;
  totals.outputTokens += u.output_tokens;
  totals.webSearches += searches;
  totals.costUsd +=
    u.input_tokens * PRICE.input +
    cacheWrite * PRICE.cacheWrite +
    cacheRead * PRICE.cacheRead +
    u.output_tokens * PRICE.output +
    searches * PRICE.webSearch;
}

export function formatUsd(n: number): string {
  return n.toLocaleString("fr-FR", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
