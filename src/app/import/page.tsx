import { requireUser } from "@/lib/auth";
import ImportForm from "./ImportForm";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  await requireUser();
  return (
    <>
      <h1>Importer des marques</h1>
      <div className="card">
        <p>
          Chargez un fichier CSV séparé par des points-virgules, comme la liste pilote. Colonnes lues : Marque, Segment,
          Société, SIREN, Ville, Site, Email de contact, Type d&apos;adresse, Opposition SIRENE, Remarque.
        </p>
        <p className="muted">
          Une marque déjà présente est mise à jour (société, ville, opposition…) sans toucher à son segment, son statut,
          son email ni ses emails préparés.
        </p>
        <ImportForm />
      </div>
    </>
  );
}
