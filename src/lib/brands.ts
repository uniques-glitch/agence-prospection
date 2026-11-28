import { query } from "./db";

export interface Brand {
  id: number;
  name: string;
  segment: string;
  company: string | null;
  siren: string | null;
  city: string | null;
  website: string | null;
  email: string | null;
  email_type: string | null;
  email_source: string | null;
  sirene_opposition: string | null;
  remark: string | null;
  contact_first_name: string | null;
  detail: string | null;
  status: string;
  country: string;
  language: string;
  source: string;
  enriched_at: Date | null;
  agent_note: string | null;
  score: number | null;
  score_reason: string | null;
  support_token: string | null;
  updated_at: Date;
}

export interface Draft {
  id: number;
  brand_id: number;
  step: string;
  subject: string;
  body: string;
  status: string;
  updated_at: Date;
  validated_at: Date | null;
  validated_by_name: string | null;
  updated_by: number | null;
}

export async function getBrand(id: number) {
  const rows = await query<Brand>("SELECT * FROM brands WHERE id = $1", [id]);
  return rows[0] ?? null;
}

export async function getDrafts(brandId: number) {
  return query<Draft>(
    `SELECT d.*, u.name AS validated_by_name FROM drafts d
     LEFT JOIN users u ON u.id = d.validated_by
     WHERE d.brand_id = $1
     ORDER BY CASE d.step WHEN 'email1' THEN 1 WHEN 'relance1' THEN 2 ELSE 3 END`,
    [brandId],
  );
}

export function hasSireneOpposition(brand: Pick<Brand, "sirene_opposition">) {
  return (brand.sirene_opposition ?? "").trim().toLowerCase().startsWith("oui");
}
