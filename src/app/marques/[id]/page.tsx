import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getBrand, getDrafts, hasSireneOpposition } from "@/lib/brands";
import { query } from "@/lib/db";
import { fillPlaceholders, footerFor, missingPlaceholders } from "@/lib/templates";
import { getSettings, missingSettings, placeholderValues } from "@/lib/settings";
import { formatDate, getLetter, supportLink } from "@/lib/letters";
import { BRAND_STATUSES, STEP_LABELS } from "@/lib/statuses";
import {
  generateDraftsAction,
  refillDraftAction,
  saveDraftAction,
  updateBrandAction,
  validateDraftAction,
} from "../../actions";

export const dynamic = "force-dynamic";

export default async function BrandPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const brand = await getBrand(Number(id));
  if (!brand) notFound();
  const [drafts, settings, activity] = await Promise.all([
    getDrafts(brand.id),
    getSettings(),
    query<{ action: string; detail: string | null; created_at: Date; name: string | null }>(
      `SELECT a.action, a.detail, a.created_at, u.name FROM activity a
       LEFT JOIN users u ON u.id = a.user_id WHERE a.brand_id = $1
       ORDER BY a.created_at DESC LIMIT 20`,
      [brand.id],
    ),
  ]);
  const values = placeholderValues(settings, brand);
  const letter = await getLetter(brand.id);
  const link = brand.support_token ? supportLink(settings.url_publique, brand.support_token) : null;
  const footer = fillPlaceholders(footerFor(brand.language), values);
  const blockers = [
    ...missingSettings(settings).map((s) => `réglage manquant : ${s}`),
    ...(brand.email ? [] : ["pas d'adresse email"]),
    "l'envoi n'est pas encore branché (pas de société ni de boîte d'envoi)",
  ];

  return (
    <>
      <p className="muted"><Link href="/marques">← Toutes les marques</Link></p>
      <h1>{brand.name}</h1>
      {hasSireneOpposition(brand) && (
        <p className="notice danger">
          Cette société a demandé à l'INSEE que ses données ne servent pas à la prospection.
          Les associés doivent décider si elle reste dans la liste.
        </p>
      )}

      <section className="card">
        <div className="grid2 muted">
          <p>Société : {brand.company || "?"} {brand.siren && `(SIREN ${brand.siren})`}</p>
          <p>Ville : {brand.city || "?"} · {brand.country}</p>
          <p>Site : {brand.website ? <a href={`https://${brand.website.replace(/^https?:\/\//, "")}`} rel="noreferrer" target="_blank">{brand.website}</a> : "?"}</p>
          <p>Type d'adresse : {brand.email_type || "?"}</p>
        </div>
        {brand.remark && <p className="muted">Remarque : {brand.remark}</p>}
        {brand.agent_note && <p className="muted">Note de l'agent : {brand.agent_note}</p>}
        {brand.score !== null && (
          <p className="muted">Chances de réponse : {"★".repeat(brand.score)}{"☆".repeat(5 - brand.score)} {brand.score_reason ? `(${brand.score_reason})` : ""}</p>
        )}
        <form action={updateBrandAction} key={brand.updated_at.toISOString()}>
          <input type="hidden" name="id" value={brand.id} />
          <div className="grid2">
            <div>
              <label htmlFor="contact_first_name">Prénom du contact</label>
              <input id="contact_first_name" name="contact_first_name" defaultValue={brand.contact_first_name ?? ""} />
            </div>
            <div>
              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" defaultValue={brand.email ?? ""} />
            </div>
            <div>
              <label htmlFor="segment">Segment</label>
              <select id="segment" name="segment" defaultValue={brand.segment}>
                <option value="A">A : créateurs et jeunes marques</option>
                <option value="B">B : marques établies</option>
                <option value="C">C : grandes maisons (envoi à la main)</option>
              </select>
            </div>
            <div>
              <label htmlFor="country">Pays</label>
              <input id="country" name="country" defaultValue={brand.country} />
            </div>
            <div>
              <label htmlFor="language">Langue des emails</label>
              <select id="language" name="language" defaultValue={brand.language}>
                <option value="fr">Français</option>
                <option value="en">Anglais</option>
              </select>
            </div>
            <div>
              <label htmlFor="status">Statut</label>
              <select id="status" name="status" defaultValue={brand.status}>
                {Object.entries(BRAND_STATUSES).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>
          <label htmlFor="detail">Détail précis sur la marque (cité dans l'email)</label>
          <input id="detail" name="detail" placeholder="ex. la photo de votre veste en lin" defaultValue={brand.detail ?? ""} />
          <label htmlFor="email_source">Où l'adresse a été trouvée</label>
          <input id="email_source" name="email_source" placeholder="ex. le site rouje.com" defaultValue={brand.email_source ?? ""} />
          <div className="row">
            <button className="secondary" type="submit">Enregistrer la fiche</button>
          </div>
        </form>
      </section>

      <h2>Lettre d'intention</h2>
      <section className="card">
        {letter ? (
          <p>
            Signée en ligne le {formatDate(letter.signed_at, "fr")} par {letter.signer_first} {letter.signer_last}, {letter.signer_role}{" "}
            ({letter.signer_email}). <Link href={`/soutien/${brand.support_token}/lettre`}>Voir la lettre</Link>
          </p>
        ) : link ? (
          <p>
            Pas encore signée. Lien de signature de la marque : <a href={link} target="_blank" rel="noreferrer">{link}</a>
          </p>
        ) : (
          <p className="muted">
            Pas encore signée. Le lien de signature apparaît quand les emails sont préparés et que l&apos;adresse publique du site
            est remplie dans les réglages.
          </p>
        )}
      </section>

      <h2>Emails</h2>
      {drafts.length === 0 ? (
        <form action={generateDraftsAction} className="card">
          <input type="hidden" name="id" value={brand.id} />
          <p>Aucun email préparé. Les emails sont créés à partir des modèles du segment {brand.segment} ({brand.language === "en" ? "en anglais" : "en français"}).</p>
          <button className="primary" type="submit">Préparer les emails</button>
        </form>
      ) : (
        drafts.map((d) => {
          const missing = missingPlaceholders(d.subject + "\n" + d.body);
          return (
            <section key={d.id} className="card">
              <div className="row" style={{ marginTop: 0, justifyContent: "space-between" }}>
                <strong>{brand.segment === "C" ? "Message (envoi à la main)" : STEP_LABELS[d.step] ?? d.step}</strong>
                {d.status === "validee" ? (
                  <span className="badge ok">
                    Validé par {d.validated_by_name} le {d.validated_at?.toLocaleDateString("fr-FR")}
                  </span>
                ) : (
                  <span className="badge">À valider</span>
                )}
              </div>
              {/* La clé force le formulaire à reprendre le texte enregistré après chaque changement. */}
              <form action={saveDraftAction} key={`${d.id}-${d.updated_at.toISOString()}-${d.status}`}>
                <input type="hidden" name="draft_id" value={d.id} />
                <label htmlFor={`subject-${d.id}`}>Objet</label>
                <input id={`subject-${d.id}`} name="subject" defaultValue={d.subject} />
                <label htmlFor={`body-${d.id}`}>Texte</label>
                <textarea id={`body-${d.id}`} name="body" defaultValue={d.body} />
                <div className="row">
                  <button className="secondary" type="submit">Enregistrer les modifications</button>
                </div>
              </form>
              {missing.length > 0 && (
                <p className="notice">
                  À compléter avant validation : {missing.join(", ")}. Remplissez la fiche ou les réglages, puis
                  cliquez sur « Remplir les éléments manquants », ou écrivez-les directement dans le texte.
                </p>
              )}
              <div className="row">
                {missing.length > 0 && (
                  <form action={refillDraftAction}>
                    <input type="hidden" name="draft_id" value={d.id} />
                    <button className="secondary" type="submit">Remplir les éléments manquants</button>
                  </form>
                )}
                <form action={validateDraftAction}>
                  <input type="hidden" name="draft_id" value={d.id} />
                  <button className="primary" type="submit" disabled={missing.length > 0 || d.status === "validee"}>
                    Valider cet email
                  </button>
                </form>
              </div>
            </section>
          );
        })
      )}

      {drafts.length > 0 && (
        <>
          <h2>Pied d'email</h2>
          <pre className="preview">{footer}</pre>
          <div className="card" style={{ marginTop: 16 }}>
            <button className="primary" type="button" disabled>Envoyer</button>
            <p className="muted">Envoi impossible pour l'instant : {blockers.join(" ; ")}.</p>
          </div>
        </>
      )}

      <h2>Historique</h2>
      {activity.length === 0 ? (
        <p className="muted">Rien pour l'instant.</p>
      ) : (
        <ul className="muted">
          {activity.map((a, i) => (
            <li key={i}>
              {a.created_at.toLocaleString("fr-FR", { timeZone: "Europe/Paris" })} · {a.name ?? "Agent"} · {a.action}
              {a.detail ? ` (${a.detail})` : ""}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
