// Transforme une ligne du CSV de prospection en fiche marque.
export interface ImportedBrand {
  name: string;
  segment: "A" | "B" | "C";
  company: string | null;
  siren: string | null;
  city: string | null;
  website: string | null;
  email: string | null;
  emailType: string | null;
  emailSource: string | null;
  sireneOpposition: string | null;
  remark: string | null;
}

function pick(row: Record<string, string>, ...keys: string[]) {
  for (const k of keys) {
    const v = row[k]?.trim();
    if (v) return v;
  }
  return null;
}

export function brandFromCsvRow(row: Record<string, string>): ImportedBrand | null {
  const name = pick(row, "Marque");
  if (!name) return null;
  const seg = (pick(row, "Segment") ?? "A").charAt(0).toUpperCase();
  const website = pick(row, "Site");
  const email = pick(row, "Email de contact", "Email");
  return {
    name,
    segment: seg === "B" || seg === "C" ? seg : "A",
    company: pick(row, "Société", "Société (Pappers)"),
    siren: pick(row, "SIREN")?.replace(/\s/g, "") ?? null,
    city: pick(row, "Ville"),
    website,
    email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null,
    emailType: pick(row, "Type d'adresse"),
    emailSource: website ? `le site ${website}` : null,
    sireneOpposition: pick(row, "Opposition SIRENE"),
    remark: pick(row, "Remarque"),
  };
}
