-- Agents autonomes : exécutions, coûts, et suivi des marques trouvées ou complétées par un agent.

CREATE TABLE agent_runs (
  id            SERIAL PRIMARY KEY,
  agent         TEXT NOT NULL,                 -- sourcing, enrichissement, redaction, chef
  status        TEXT NOT NULL DEFAULT 'en_cours', -- en_cours, termine, erreur, bloque
  triggered_by  INTEGER REFERENCES users(id) ON DELETE SET NULL, -- vide = lancement automatique
  started_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at   TIMESTAMPTZ,
  items         INTEGER NOT NULL DEFAULT 0,   -- marques traitées
  summary       TEXT,                          -- résumé court de l'exécution
  report        TEXT,                          -- point du jour (chef d'agence)
  error         TEXT,
  input_tokens  INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  web_searches  INTEGER NOT NULL DEFAULT 0,
  cost_usd      NUMERIC(10, 4) NOT NULL DEFAULT 0
);

CREATE INDEX agent_runs_started_idx ON agent_runs (started_at DESC);

ALTER TABLE brands ADD COLUMN source TEXT NOT NULL DEFAULT 'csv';   -- csv, agent
ALTER TABLE brands ADD COLUMN enriched_at TIMESTAMPTZ;              -- dernier passage de l'agent Enrichissement
ALTER TABLE brands ADD COLUMN agent_note TEXT;                      -- ce que l'agent a trouvé ou n'a pas trouvé

-- Marques internationales : pays et langue des emails (fr ou en).
ALTER TABLE brands ADD COLUMN country TEXT NOT NULL DEFAULT 'France';
ALTER TABLE brands ADD COLUMN language TEXT NOT NULL DEFAULT 'fr';
