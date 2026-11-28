-- Schéma initial de l'agence de prospection

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

-- Une marque à contacter. Le statut suit le parcours décrit dans le plan de l'agence.
CREATE TABLE brands (
  id                SERIAL PRIMARY KEY,
  name              TEXT NOT NULL UNIQUE,
  segment           TEXT NOT NULL DEFAULT 'A',   -- A, B ou C
  company           TEXT,
  siren             TEXT,
  city              TEXT,
  website           TEXT,
  email             TEXT,
  email_type        TEXT,
  email_source      TEXT,
  sirene_opposition TEXT,                        -- Oui, Non, ou texte libre
  remark            TEXT,
  contact_first_name TEXT,
  detail            TEXT,                        -- détail précis sur la marque, cité dans l'email
  status            TEXT NOT NULL DEFAULT 'a_rediger',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un email préparé pour une marque (email 1, relance 1, relance 2).
CREATE TABLE drafts (
  id              SERIAL PRIMARY KEY,
  brand_id        INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  step            TEXT NOT NULL,                 -- email1, relance1, relance2
  subject         TEXT NOT NULL,
  body            TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'a_valider', -- a_valider, validee
  updated_by      INTEGER REFERENCES users(id),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  validated_by    INTEGER REFERENCES users(id),
  validated_at    TIMESTAMPTZ,
  UNIQUE (brand_id, step)
);

-- Réglages communs : nom de l'app, raison sociale, SIREN...
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Journal : qui a fait quoi, et quand.
CREATE TABLE activity (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  brand_id   INTEGER REFERENCES brands(id) ON DELETE CASCADE,
  action     TEXT NOT NULL,
  detail     TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX activity_brand_idx ON activity (brand_id, created_at DESC);
