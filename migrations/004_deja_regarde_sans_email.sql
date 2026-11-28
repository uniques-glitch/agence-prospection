-- 1. Marques déjà regardées par l'agent Sourcing, ajoutées ou non, pour ne pas les lui reproposer.
CREATE TABLE sourcing_seen (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  name_key      TEXT NOT NULL UNIQUE,  -- nom normalisé (minuscules, sans accents ni ponctuation)
  domain        TEXT,
  country       TEXT,
  outcome       TEXT NOT NULL,         -- ajoutee, deja_liste, site_injoignable, site_absent
  note          TEXT,
  times_seen    INTEGER NOT NULL DEFAULT 1,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sourcing_seen_domain_idx ON sourcing_seen (domain);

-- 2. Les marques sans email ne sont plus « À rédiger » mais « Sans email ».
-- Le passage de l'un à l'autre se fait tout seul dès qu'un email est ajouté ou retiré.
ALTER TABLE brands ALTER COLUMN status SET DEFAULT 'a_enrichir';

CREATE FUNCTION brands_status_from_email() RETURNS trigger AS $$
BEGIN
  IF NEW.status IN ('a_enrichir', 'a_rediger') THEN
    NEW.status := CASE WHEN NEW.email IS NULL OR btrim(NEW.email) = '' THEN 'a_enrichir' ELSE 'a_rediger' END;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER brands_status_from_email
  BEFORE INSERT OR UPDATE ON brands
  FOR EACH ROW EXECUTE FUNCTION brands_status_from_email();

UPDATE brands SET status = 'a_enrichir' WHERE status = 'a_rediger' AND (email IS NULL OR btrim(email) = '');
