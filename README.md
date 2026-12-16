# Paroisse Saint Joachim · Angré Extension

Site web de la paroisse catholique Saint Joachim d'Angré Extension (Abidjan), avec espace d'administration par code PIN et médiathèque photo.

- **Spécification** : [docs/SPEC.md](docs/SPEC.md)
- **Stack** : Next.js 16 (TypeScript) · Supabase (Postgres + Storage) · Vercel

## Démarrer en local

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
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
| `NEXT_PUBLIC_SITE_URL` | adresse du site | Plan du site, partage |

Changer le PIN : générer une nouvelle empreinte (`npm run pin:hash`, ou vider `ADMIN_PIN_HASH` pour retrouver l'outil de la page de connexion), la mettre dans Vercel, redéployer.
Déconnecter tout le monde : remplacer `ADMIN_SESSION_SECRET`.

## Déployer sur Vercel

1. Vercel › Add New › Project › importer `alexmardocheehunter/paroissesaintjoachim`.
2. Framework : Next.js (détecté). Saisir les variables ci-dessus (Production et Preview).
3. Deploy. Chaque push sur `main` redéploie le site.

## Base de données

Les migrations sont dans `supabase/migrations/` et sont déjà appliquées au projet Supabase `saintjoachim`.
Pour une nouvelle base : les exécuter dans l'ordre (SQL Editor ou `supabase db push`).

## Organisation du code

```
app/(site)/        pages publiques
app/admin/         espace d'administration (connexion PIN + pages protégées)
app/actions/       actions serveur (public, admin)
components/site/   composants de la maquette (en-tête, galerie, horaires…)
components/admin/  formulaires, envoi de photos
lib/               accès aux données, sécurité, validation, calcul liturgique
proxy.ts           filtre d'accès à /admin
supabase/          migrations SQL
```
