"use client";

import { useActionState } from "react";
import { importCsvAction } from "../actions";

export default function ImportForm() {
  const [state, action, pending] = useActionState(importCsvAction, { message: null, error: false });
  return (
    <form action={action}>
      <label htmlFor="file">Fichier CSV</label>
      <input id="file" name="file" type="file" accept=".csv,text/csv" required />
      {state.message && <p className={state.error ? "notice danger" : "notice"}>{state.message}</p>}
      <div className="row">
        <button className="primary" type="submit" disabled={pending}>
          {pending ? "Import en cours…" : "Importer"}
        </button>
      </div>
    </form>
  );
}
