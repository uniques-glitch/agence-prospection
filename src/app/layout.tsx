import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "./actions";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agence de prospection",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="fr">
      <body>
        {user && (
          <header className="top">
            <Link href="/" className="brand">Agence de prospection</Link>
            <Link href="/">Tableau de bord</Link>
            <Link href="/agents">Agents</Link>
            <Link href="/marques">Marques</Link>
            <Link href="/lettres">Lettres</Link>
            <Link href="/ressources">Ressources</Link>
            <Link href="/import">Importer</Link>
            <Link href="/parametres">Réglages</Link>
            <span className="spacer" />
            <Link href="/compte" title="Mon compte">Mon compte ({user.name})</Link>
            <form action={logoutAction}>
              <button type="submit">Se déconnecter</button>
            </form>
          </header>
        )}
        <main>{children}</main>
      </body>
    </html>
  );
}
