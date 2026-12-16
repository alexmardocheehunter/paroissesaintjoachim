# Paroisse Saint Joachim · Angré Extension

Site web de la paroisse catholique Saint Joachim d'Angré Extension (Abidjan), avec espace d'administration par code PIN et médiathèque photo.

- **Spécification** : [docs/SPEC.md](docs/SPEC.md)
- **Stack** : Next.js 16 (TypeScript) · Supabase (Postgres + Storage) · Vercel

## Démarrer en local

```bash
npm install
cp .env.example .env            # puis remplir les valeurs
npm run pin:hash -- 12345678 # copier le résultat dans ADMIN_PIN_HASH
npm run secret               # copier le résultat dans ADMIN_SESSION_SECRET
npm run dev                  # http://localhost:3000 et http://localhost:3000/admin
```

## Variables d'environnement

| Variable | Où la trouver | Rôle |
|---|---|---|
| `SUPABASE_URL` | Supabase › Project Settings › API | Adresse du projet |
| `SUPABASE_PUBLISHABLE_KEY` | idem, clé « publishable » (ou ancienne clé `anon`) | Lecture du contenu publié |
| `SUPABASE_SECRET_KEY` | idem, clé « secret » (ou ancienne `service_role`) | Écritures de l'admin. **Ne jamais la publier.** |
| `ADMIN_PIN_HASH` | page `/admin/connexion` du site (tant que la variable est vide) ou `npm run pin:hash -- <code>` | Empreinte du PIN (le PIN lui-même n'est stocké nulle part) |
| `ADMIN_SESSION_SECRET` | `npm run secret` | Signature des sessions (32 caractères minimum) |
| `NEXT_PUBLIC_SITE_URL` | adresse du site (ex. `https://paroisse-saint-joachim.vercel.app`) | Plan du site, partage, webhook Apify |
| `APIFY_TOKEN` | Apify › Account › Integrations | Jeton de l'acteur Facebook (ne jamais le publier) |
| `APIFY_FACEBOOK_TASK_ID` | `npm run apify:setup` | Tâche Apify planifiée à lancer |
| `FACEBOOK_SYNC_SECRET` | `npm run apify:setup` | Secret du webhook Apify et de `/api/facebook/sync` |
| `CRON_SECRET` | `npm run apify:setup` | Secret du cron Vercel quotidien de rattrapage |

Changer le PIN : générer une nouvelle empreinte (`npm run pin:hash`, ou vider `ADMIN_PIN_HASH` pour retrouver l'outil de la page de connexion), la mettre dans Vercel, redéployer.
Déconnecter tout le monde : remplacer `ADMIN_SESSION_SECRET`.

## Synchronisation Facebook (Apify)

Un jeton API ne surveille rien tout seul : Apify exécute l'acteur `apify/facebook-posts-scraper` sur la page [`DieuBatit`](https://www.facebook.com/DieuBatit) via une **tâche planifiée une fois par jour** (18 h, heure d’Abidjan, pour ménager le crédit Apify), puis prévient le site par **webhook** dès qu'un run réussit. Le site copie alors les nouvelles publications dans Supabase (`articles`, et `evenements` pour les posts concernés), ainsi que leurs photos dans le bucket `photos` (les URL Facebook expirent). Un **cron Vercel quotidien** (21 h UTC) rattrape le dernier run réussi si le webhook n'est pas appelé. Tout est aussi pilotable depuis `/admin/facebook`.

Mise en place :

1. Appliquer la migration `supabase/migrations/20261216000006_facebook_sync.sql` dans Supabase (SQL Editor ou `supabase db push`).
2. Renseigner `APIFY_TOKEN` dans `.env`, puis lancer :
   ```bash
   npm run apify:setup -- --site https://paroisse-saint-joachim.vercel.app
   ```
   Le script crée (ou met à jour) la tâche Apify, sa planification et le webhook. Il ajoute dans `.env` `APIFY_FACEBOOK_TASK_ID`, `FACEBOOK_SYNC_SECRET`, `CRON_SECRET` et `NEXT_PUBLIC_SITE_URL`. Sans `--site`, il crée seulement la tâche et la planification ; relancez-le avec l'adresse publique une fois le site déployé.
3. Recopier dans Vercel (Production et Preview) : `APIFY_TOKEN`, `APIFY_FACEBOOK_TASK_ID`, `FACEBOOK_SYNC_SECRET`, `CRON_SECRET` et `NEXT_PUBLIC_SITE_URL`, puis redéployer.
4. Pour un **premier import** de publications déjà collectées : dans `/admin/facebook`, coller l'identifiant d'un dataset Apify (Apify Console › Storage › Datasets) et cliquer sur « Importer ce dataset » (25 publications les plus récentes), ou appeler `POST /api/facebook/sync` avec `{ "datasetId": "..." }`.

Comportement :

- Chaque run est limité à **10 posts** (`resultsLimit`), aux publications de moins de **3 jours** (`onlyPostsNewerThan`) et à **0,25 $** maximum (`maxTotalChargeUsd`) pour rester dans les crédits gratuits Apify. Ne relancez pas l'acteur sur des centaines de posts : 600 posts avaient coûté 3 $.
- Les posts déjà importés ne sont jamais dupliqués (index unique `source, source_id`) et ne sont pas écrasés : une actualité modifiée dans l'admin garde vos corrections. Un run qui repasse sur un post récent le relit donc sans le réimporter (coût Apify minime).
- Par défaut les posts sont publiés directement (`FACEBOOK_AUTO_PUBLISH=true`) ; mettre `false` pour les importer en brouillons à relire dans `/admin/actualites`.
- **Agenda** : un post contenant le hashtag `#agenda` (modifiable via `FACEBOOK_EVENT_HASHTAGS`) et une date avec une heure lisible crée un rendez-vous, par exemple `#agenda 24/12/2026 à 18h30` ou `#agenda 5 janvier 2027 à 9 h`. Un post ancien ou sans date précise reste une actualité.
- Un run encore en cours au bout d'une minute est signalé « en cours » ; le webhook ou le cron quotidien termine l'import.
- Alternative RSS : Facebook ne fournit plus de flux RSS officiel pour les pages ; les ponts tiers (rss.app, RSSHub…) sont non officiels et fragiles. Apify reste la solution retenue.

## Déployer sur Vercel

1. Vercel › Add New › Project › importer `alexmardocheehunter/paroissesaintjoachim`.
2. Framework : Next.js (détecté). Saisir les variables ci-dessus (Production et Preview).
3. Deploy. Chaque push sur `main` redéploie le site.

## Base de données

Les migrations sont dans `supabase/migrations/` et s'exécutent dans l'ordre (SQL Editor ou `supabase db push`).
La migration `20261216000006_facebook_sync.sql` doit être appliquée avant d'utiliser la synchronisation Facebook.

## Organisation du code

```
app/(site)/        pages publiques
app/admin/         espace d'administration (connexion PIN + pages protégées)
app/actions/       actions serveur (public, admin, Facebook)
app/api/facebook/  webhook Apify et rattrapage cron (/api/facebook/sync)
components/site/   composants de la maquette (en-tête, galerie, horaires…)
components/admin/  formulaires, envoi de photos, synchronisation Facebook
lib/               accès aux données, sécurité, validation, calcul liturgique, import Facebook
scripts/           génération du PIN, configuration Apify (apify-setup.mjs)
proxy.ts           filtre d'accès à /admin
supabase/          migrations SQL
vercel.json        cron quotidien de rattrapage de la synchronisation Facebook
```
