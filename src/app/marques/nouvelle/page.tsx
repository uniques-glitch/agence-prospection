import Link from "next/link";
import { requireUser } from "@/lib/auth";
import AddBrandForm from "./AddBrandForm";

export const dynamic = "force-dynamic";

export default async function NewBrandPage() {
  await requireUser();
  return (
    <>
      <p><Link href="/marques">← Marques</Link></p>
      <h1>Ajouter une marque</h1>
      <div className="card">
        <p className="muted">
          Seulement une adresse vue sur le site de la marque, ses réseaux ou un document public. Ne jamais deviner une adresse
          (prenom@marque.com…). Avec un email, la marque va directement dans « À rédiger » ; sans email, dans « Sans email »,
          où l&apos;agent Enrichissement le cherchera.
        </p>
        <AddBrandForm />
      </div>
    </>
  );
}
