# Facebook Scraper — page « Dieu Bâtit »

Scraping complet de la page Facebook [facebook.com/DieuBatit](https://www.facebook.com/DieuBatit)
(Paroisse Saint Joachim Angré Extension, Abidjan) via **Apify** : posts, textes, dates, réactions, liens, photos — jusqu'à **600 posts**.

> ⚠️ L'URL exacte est `https://www.facebook.com/DieuBatit` (sans « n » final). `DieuBatitn` renvoie `not_available`.

## Ce que ça récupère

| Donnée | Détail |
|---|---|
| Textes | Contenu complet de chaque post |
| Dates | Date/heure de publication |
| Liens | URL du post, liens externes |
| Engagement | J'aime, commentaires, partages, réactions |
| Médias | Toutes les images des posts (téléchargées en local) |
| Photos de la page | Onglet Photos / albums (téléchargées en local) |

## Coût

- **Posts** : 5 $ / 1 000 posts sur le plan gratuit (4 $ sur Starter) → **600 posts ≈ 3 $**
- **Photos de page** : ~1,10 $ / 1 000 photos
- Le plan gratuit Apify inclut **5 $ de crédit par mois** → 600 posts + 600 photos rentrent dans le crédit gratuit (~3,66 $).
- 200 posts coûtent ~1 $.

## Installation (déjà faite)

```powershell
npm install
```

## Configuration

1. Crée un compte sur <https://console.apify.com/sign-up> (gratuit).
2. Copie ton token API : <https://console.apify.com/settings/integrations>.
3. Colle-le dans le fichier `.env` :

```
APIFY_TOKEN=apify_api_xxxxxxxxxxxxxxxxxxxx
```

4. Vérifie :

```powershell
npm run check
```

## Lancer le scraping

```powershell
npm run scrape
```

Options :

```powershell
npm run scrape -- --max=200          # limiter à 200 posts
npm run scrape -- --url=https://www.facebook.com/UneAutrePage
npm run scrape -- --no-page-photos   # posts uniquement (pas l'onglet Photos)
npm run scrape -- --no-photos        # ne pas télécharger les images
npm run test-run                     # test rapide : 5 posts, sans photos de page

# Reprendre un run Apify déjà payé (sans relancer l'acteur) :
npm run scrape -- --run-id=<RUN_POSTS> --page-photos-run-id=<RUN_PHOTOS>

# Voir les derniers runs et leur statut :
node --env-file=.env src/run-status.mjs --recent
```

> En cas de coupure réseau pendant un run, le script réessaie automatiquement (jusqu'à 60 fois).
> Si tu dois reprendre : relance avec `--run-id` et `--page-photos-run-id` — les photos déjà téléchargées sont ignorées.

Tout est configurable aussi dans `config.json` (`maxPosts`, `scrapePagePhotos`, etc.).

## Résultats (dossier `data/`)

| Fichier | Contenu |
|---|---|
| `posts.json` | Tous les posts complets (données brutes Apify incluses) |
| `posts.csv` | Tableur : texte, date, likes, commentaires, partages, fichiers photos |
| `textes.txt` | Tous les textes à la suite, pour lecture/analyse |
| `gallery.html` | **Galerie visuelle** : ouvre-la dans ton navigateur |
| `photos/` | Toutes les photos des posts (nommées par date + post) |
| `page-photos/` | Photos de l'onglet Photos de la page |
| `page-photos.json` | Métadonnées des photos de la page |
| `summary.json` | Résumé : nombre de posts, photos, coût estimé, liens des runs |

## Notes

- Seules les pages **publiques** peuvent être scrapées (c'est le cas de Dieu Bâtit).
- Si un run échoue, ouvre le lien `consoleUrl` dans `summary.json` pour voir les logs Apify.
- Les photos sont téléchargées depuis les CDN Facebook ; quelques échecs isolés sont possibles (le script continue).
- Facebook limite parfois la profondeur de l'historique ; `resultsLimit` est un maximum, pas une garantie.
