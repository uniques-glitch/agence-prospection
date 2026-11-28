"use client";

import { useActionState } from "react";
import { addBrandAction } from "../../actions";

export default function AddBrandForm() {
  const [state, action, pending] = useActionState(addBrandAction, { error: null, values: {}, attempt: 0 })
  const v = state.values;
  return (
    <form action={action} key={state.attempt}>
      <div className="grid2">
        <div>
          <label htmlFor="name">Nom de la marque *</label>
          <input id="name" name="name" defaultValue={v.name} required />
        </div>
        <div>
          <label htmlFor="website">Site</label>
          <input id="website" name="website" defaultValue={v.website} placeholder="ex. marque.com" />
        </div>
        <div>
          <label htmlFor="email">Email de contact</label>
          <input id="email" name="email" defaultValue={v.email} type="email" />
        </div>
        <div>
          <label htmlFor="email_source">Où l&apos;adresse a été trouvée (obligatoire avec un email)</label>
          <input id="email_source" name="email_source" defaultValue={v.email_source} placeholder="ex. la page contact de marque.com" />
        </div>
        <div>
          <label htmlFor="contact_first_name">Prénom du contact</label>
          <input id="contact_first_name" name="contact_first_name" defaultValue={v.contact_first_name} />
        </div>
        <div>
          <label htmlFor="segment">Segment</label>
          <select id="segment" name="segment" defaultValue={v.segment ?? "A"}>
            <option value="A">A : créateurs et jeunes marques</option>
            <option value="B">B : marques établies</option>
            <option value="C">C : grandes maisons (envoi à la main)</option>
          </select>
        </div>
        <div>
          <label htmlFor="country">Pays</label>
          <input id="country" name="country" defaultValue={v.country ?? "France"} />
        </div>
        <div>
          <label htmlFor="city">Ville</label>
          <input id="city" name="city" defaultValue={v.city} />
        </div>
        <div>
          <label htmlFor="language">Langue des emails</label>
          <select id="language" name="language" defaultValue={v.language ?? "fr"}>
            <option value="fr">Français</option>
            <option value="en">Anglais</option>
          </select>
        </div>
      </div>
      <label htmlFor="detail">Détail précis sur la marque (cité dans l&apos;email)</label>
      <input id="detail" name="detail" defaultValue={v.detail} placeholder="ex. la photo de votre veste en lin" />
      <label htmlFor="remark">Remarque</label>
      <input id="remark" name="remark" defaultValue={v.remark} placeholder="ex. rencontrée au salon Who's Next" />
      {state.error && <p className="notice danger">{state.error}</p>}
      <div className="row">
        <button className="primary" type="submit" disabled={pending}>
          {pending ? "Ajout…" : "Ajouter la marque"}
        </button>
      </div>
    </form>
  );
}
