import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ResourcesPage() {
  await requireUser();
  const settings = await getSettings();
  const appLink = settings.lien_app?.trim();
  return (
    <>
      <h1>Ressources</h1>
      <p className="muted">Documents internes, réservés aux associés connectés.</p>

      <section className="card">
        <h2>Vidéo de démo de l&apos;app</h2>
        <p className="muted">
          35 secondes, version test. Usage interne seulement : l&apos;app montre encore de vraies marques (Zara, Massimo Dutti, Maison
          Margiela, Ralph Lauren) sans leur accord. Ne pas l&apos;envoyer aux marques ni la publier.
        </p>
        <video className="demo-video" src="/ressources/video" controls playsInline preload="metadata" />
        <p><a href="/ressources/video" download="look-and-buy-demo-interne.mp4">Télécharger la vidéo</a></p>
      </section>

      <section className="card">
        <h2>Version test de l&apos;app</h2>
        {appLink ? (
          <p><a href={appLink} target="_blank" rel="noopener noreferrer">Ouvrir l&apos;app</a> <span className="muted">(nouvel onglet)</span></p>
        ) : (
          <p className="muted">Pas encore de lien. Ajoutez-le dans <Link href="/parametres">Réglages</Link>, champ « Lien vers la version test de l&apos;app ».</p>
        )}
      </section>
    </>
  );
}
