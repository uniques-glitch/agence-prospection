# Agence de prospection

Webapp interne des associés : des agents trouvent des marques, lisent leurs sites et préparent les emails qui leur demandent de soutenir le projet par une lettre d'intention. Les associés valident chaque email.

## Ce que fait cette première version

- Connexion personnelle pour chaque associé (mot de passe chiffré, session de 7 jours, blocage de 15 minutes après 5 essais ratés).
- Liste des marques importée depuis le CSV de prospection, avec filtres par statut et un repère sur les sociétés en opposition SIRENE.
- Fiche marque : prénom du contact, détail précis cité dans l'email, segment, statut.
- Emails préparés à partir des modèles (email 1, relance 1, relance 2 ; un seul message pour le segment C). Chaque email se modifie puis se valide. Un email qui contient encore un élément entre accolades, comme `{App}` ou `{Prénom}`, ne peut pas être validé.
- Import des marques depuis un fichier CSV, directement dans l'application (menu « Importer »).
- Réglages communs : nom de l'app, raison sociale, SIREN, ville du siège, liens de confidentialité et de désinscription, adresse d'envoi.
- Historique : qui a modifié ou validé quoi, et quand.
- Tableau de bord : chiffres clés, point du jour du chef d'agence, avancement des marques, derniers passages des agents.
- Agents autonomes (page « Agents ») :
  - **Sourcing** cherche de nouvelles marques de prêt-à-porter, en France et à l'étranger, avec leur site officiel. Doublons écartés. Pour une société française : annuaire officiel et opposition SIRENE.
  - **Enrichissement** lit le site de chaque marque : email publié, prénom du contact, détail à citer, SIREN. Une adresse qui n'est pas écrite sur le site est refusée.
  - **Rédaction** prépare les emails (français ou anglais selon la marque) et les relit. Les marques en opposition SIRENE sont laissées de côté tant que les associés n'ont pas tranché.
  - **Chef d'agence** écrit le point du jour.
  - Chaque passage est noté dans le journal avec son coût. Les agents s'arrêtent au plafond mensuel réglé sur la page Agents.
  - Envoi et Réponses viendront quand la société et la boîte d'envoi existeront.
- Marques internationales : pays et langue des emails sur chaque fiche, modèles en anglais.
- Note des marques : l'agent Enrichissement donne à chaque marque une note de 1 à 5 (chances de réponse). La liste et l'agent Rédaction passent d'abord par les mieux notées.
- Signature en ligne de la lettre d'intention : chaque marque a un lien personnel (`/soutien/…`, sans connexion) avec la présentation, la vidéo de démo et la lettre déjà remplie. La relance 1 contient ce lien. Une lettre signée passe la marque en « Lettre reçue » et apparaît dans le menu « Lettres », imprimable en PDF.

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

`npm run user:create` sur une adresse existante remplace son mot de passe. Chaque associé peut ensuite choisir son propre mot de passe : lien « Mon compte » en haut à droite.

## Agents

Les agents utilisent l'API Claude (modèle `claude-opus-5-5`, modifiable avec `AGENTS_MODEL` dans `.env`). La clé se crée sur console.anthropic.com et se met dans le `.env` du serveur :

```
ANTHROPIC_API_KEY=la-clé
```

Lancer à la main : bouton « Lancer maintenant » sur la page Agents, ou dans le terminal :

```bash
npm run agents:run -- tout            # ou sourcing, enrichissement, redaction, chef
```

Le code des agents est dans `src/lib/agents/` : un fichier par agent, avec ses consignes à Claude en tête.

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
- `src/lib/agents/` : les agents (sourcing, enrichissement, rédaction, chef d'agence) et leur lancement.
- `scripts/` : migration, création de compte, import du CSV, lancement des agents.

## Mise en ligne sur AlwaysData

Compte `agence-lb`, serveurs à Paris. Dans le terminal SSH :

```bash
cd ~/agence-prospection
git pull                 # récupère la dernière version
npm ci
npm run db:migrate
npm run build
```

Puis redémarrer le site dans Web → Sites.

Passage automatique des agents chaque matin : dans Avancé → Tâches planifiées, ajouter une tâche de type « Commande » :

```
cd $HOME/agence-prospection && npm run agents:run -- tout --auto
```

avec la fréquence « tous les jours à 7 h ». L'option `--auto` respecte le réglage « Lancement automatique » de la page Agents. Le site est de type Node.js, avec la commande `npx next start -H $IP -p $PORT` et le répertoire de travail `agence-prospection`. Le fichier `.env` du serveur contient `DATABASE_URL`, `COOKIE_SECURE=true` et `ANTHROPIC_API_KEY` ; il n'est jamais envoyé sur GitHub.
