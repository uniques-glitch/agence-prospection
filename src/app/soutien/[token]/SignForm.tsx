"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signLetterAction } from "../actions";
import { TEXTS, type Lang } from "../texts";

export default function SignForm({ token, lang, company }: { token: string; lang: Lang; company: string }) {
  const t = TEXTS[lang];
  const [state, action, pending] = useActionState(signLetterAction, { error: null, done: false });
  if (state.done) {
    return (
      <section className="card">
        <h2 style={{ marginTop: 0 }}>{t.thanks}</h2>
        <p>{t.thanksText}</p>
        <Link href={`/soutien/${token}/lettre`}>{t.print}</Link>
      </section>
    );
  }
  return (
    <form action={action} className="card">
      <input type="hidden" name="token" value={token} />
      <label htmlFor="company">{t.company}</label>
      <input id="company" name="company" defaultValue={company} required maxLength={200} />
      <div className="grid2">
        <div>
          <label htmlFor="first_name">{t.firstName}</label>
          <input id="first_name" name="first_name" autoComplete="given-name" required maxLength={100} />
        </div>
        <div>
          <label htmlFor="last_name">{t.lastName}</label>
          <input id="last_name" name="last_name" autoComplete="family-name" required maxLength={100} />
        </div>
        <div>
          <label htmlFor="role">{t.role}</label>
          <input id="role" name="role" autoComplete="organization-title" required maxLength={100} />
        </div>
        <div>
          <label htmlFor="city">{t.city}</label>
          <input id="city" name="city" required maxLength={100} />
        </div>
      </div>
      <label htmlFor="email">{t.email}</label>
      <input id="email" name="email" type="email" autoComplete="email" required maxLength={200} />
      <label className="check">
        <input type="checkbox" name="consent" value="oui" required /> {t.consent}
      </label>
      {state.error && <p className="notice danger">{state.error}</p>}
      <div className="row">
        <button className="primary" type="submit" disabled={pending}>{pending ? t.signing : t.sign}</button>
      </div>
      <p className="muted">{t.privacy}</p>
    </form>
  );
}
