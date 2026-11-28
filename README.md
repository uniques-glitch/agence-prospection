# Agence de prospection

Webapp interne des associés pour préparer les emails qui demandent aux marques de soutenir le projet par une lettre d'intention.

## Ce que fait cette première version

- Connexion personnelle pour chaque associé (mot de passe chiffré, session de 7 jours, blocage de 15 minutes après 5 essais ratés).
- Liste des marques importée depuis le CSV de prospection, avec filtres par statut et un repère sur les sociétés en opposition SIRENE.
- Fiche marque : prénom du contact, détail précis cité dans l'email, segment, statut.
- Emails préparés à partir des modèles (email 1, relance 1, relance 2 ; un seul message pour le segment C). Chaque email se modifie puis se valide. Un email qui contient encore un élément entre accolades, comme `{App}` ou `{Prénom}`, ne peut pas être validé.
- Import des marques depuis un fichier CSV, directement dans l'application (menu « Importer »).
- Réglages communs : nom de l'app, raison sociale, SIREN, ville du siège, liens de confidentialité et de désinscription, adresse d'envoi.
- Historique : qui a modifié ou validé quoi, et quand.

**Aucun email ne part.** Le bouton « Envoyer » reste bloqué : l'envoi sera branché quand la société, le nom de l'app et la boîte d'envoi existeront.

## Lancer en local

Il faut Node.js 22 et Docker (ou un PostgreSQL déjà installé).

```bash
cp .env.example .env
docker compose up -d          # base PostgreSQL locale
npm install
npm run db:migrate            # crée les tables
npm run marques:import -- pilote-marques-contacts.csv
npm run user:create -- prenom@exemple.fr "Prénom"   # affiche un mot de passe provisoire
npm run dev                   # http://localhost:3000
```

`npm run user:create` sur une adresse existante remplace son mot de passe.

## Vérifications

```bash
npm test          # tests des modèles et de l'import
npm run typecheck
npm run build
```

## Organisation du code

- `migrations/` : schéma de la base, en SQL. Un nouveau fichier `002_….sql` s'applique avec `npm run db:migrate`.
- `src/lib/templates.ts` : les modèles d'emails. C'est ici qu'on change les textes.
- `src/lib/statuses.ts` : la liste des statuts d'une marque.
- `src/lib/settings.ts` : les réglages communs.
- `src/app/` : les pages (liste, fiche marque, réglages, connexion) et les actions du serveur (`actions.ts`).
- `scripts/` : migration, création de compte, import du CSV.

## Mise en ligne sur AlwaysData

Compte `agence-lb`, serveurs à Paris. Dans le terminal SSH :

```bash
cd ~/agence-prospection
git pull                 # récupère la dernière version
npm ci
npm run db:migrate
npm run build
```

Puis redémarrer le site dans Web → Sites. Le site est de type Node.js, avec la commande `npx next start -H $IP -p $PORT` et le répertoire de travail `agence-prospection`. Le fichier `.env` du serveur contient `DATABASE_URL` et `COOKIE_SECURE=true` ; il n'est jamais envoyé sur GitHub.
