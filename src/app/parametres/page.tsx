import { requireUser } from "@/lib/auth";
import { getSettings, SETTING_FIELDS } from "@/lib/settings";
import { saveSettingsAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireUser();
  const settings = await getSettings();
  return (
    <>
      <h1>Réglages</h1>
      <p className="muted">
        Ces informations remplissent les emails et le pied d'email. Tant qu'il en manque une, aucun email ne peut
        partir.
      </p>
      <form action={saveSettingsAction} className="card">
        {SETTING_FIELDS.map((f) => (
          <div key={f.key}>
            <label htmlFor={f.key}>{f.label}</label>
            <input id={f.key} name={f.key} defaultValue={settings[f.key]} />
            {f.hint && <p className="muted" style={{ margin: "4px 0 0" }}>{f.hint}</p>}
          </div>
        ))}
        <div className="row">
          <button className="primary" type="submit">Enregistrer</button>
        </div>
      </form>
    </>
  );
}
