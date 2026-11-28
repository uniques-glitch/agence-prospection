-- Note des marques (chances de réponse) et lettres d'intention signées en ligne.

ALTER TABLE brands ADD COLUMN score INTEGER;          -- 1 à 5, donnée par l'agent Enrichissement
ALTER TABLE brands ADD COLUMN score_reason TEXT;
ALTER TABLE brands ADD COLUMN support_token TEXT UNIQUE; -- lien personnel vers la page de signature

CREATE TABLE letters (
  id            SERIAL PRIMARY KEY,
  brand_id      INTEGER NOT NULL UNIQUE REFERENCES brands(id) ON DELETE CASCADE,
  company_name  TEXT NOT NULL,
  signer_first  TEXT NOT NULL,
  signer_last   TEXT NOT NULL,
  signer_role   TEXT NOT NULL,
  signer_email  TEXT NOT NULL,
  city          TEXT NOT NULL,
  language      TEXT NOT NULL,
  letter_text   TEXT NOT NULL,                  -- texte exact signé
  signed_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip            TEXT,
  user_agent    TEXT
);
