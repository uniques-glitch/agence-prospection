"use client";

import { useActionState } from "react";
import { changePasswordAction } from "../actions";

export default function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, { message: null, error: false });
  return (
    <form action={action} className="card" key={state.error ? "err" : state.message ?? "new"}>
      <label htmlFor="current">Mot de passe actuel</label>
      <input id="current" name="current" type="password" autoComplete="current-password" required />
      <label htmlFor="next">Nouveau mot de passe (10 caractères au moins)</label>
      <input id="next" name="next" type="password" autoComplete="new-password" minLength={10} required />
      <label htmlFor="confirm">Nouveau mot de passe, une deuxième fois</label>
      <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
      {state.message && <p className={`notice ${state.error ? "danger" : ""}`} style={{ marginTop: 12 }}>{state.message}</p>}
      <div className="row">
        <button className="primary" type="submit" disabled={pending}>Changer le mot de passe</button>
      </div>
    </form>
  );
}
