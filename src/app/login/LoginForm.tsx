"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, { error: null, email: "" });
  return (
    <form action={action}>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="username" defaultValue={state.email} key={state.email} required />
      <label htmlFor="password">Mot de passe</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required />
      {state.error && <p className="notice danger">{state.error}</p>}
      <div className="row">
        <button className="primary" type="submit" disabled={pending}>Se connecter</button>
      </div>
    </form>
  );
}
