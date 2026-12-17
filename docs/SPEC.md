# Site de la paroisse Saint Joachim d'Angré Extension · Spécification v1

Version du 15 décembre 2026. Base : maquette HTML v1 validée (charte marron / blanc / beige, typographies Anton, Source Sans 3, Cormorant Garamond).

## 1. Objectifs

- Donner aux paroissiens les informations utiles en quelques secondes sur téléphone : prochaine messe, horaires, annonces, agenda, contact.
- Sortir les photos d'événements de Facebook : une médiathèque par albums, propre à la paroisse.
- Permettre une mise à jour **chaque semaine** par une personne non technique (secrétariat, OPPJ), depuis un téléphone, sans compte ni mot de passe à gérer : un **code PIN**.
- Rester gratuit à héberger au démarrage (offres gratuites Vercel et Supabase).

## 2. Choix techniques

| Élément | Choix | Pourquoi |
|---|---|---|
| Application | **Next.js 16 (App Router) + TypeScript** | Mini-app TypeScript validée par Alex ; pages publiques rendues côté serveur et mises en cache (rapides sur mobile, bien référencées) ; actions serveur pour l'admin, sans API séparée. |
| Base de données | **Supabase Postgres** (projet `saintjoachim`, eu-central-2) | Base relationnelle gérée, sauvegardes, interface d'administration de secours. |
| Photos | **Supabase Storage**, bucket public `photos` | Stockage illimité en nombre de fichiers, URL directes, 1 Go gratuit. |
| Hébergement | **Vercel** (temporaire, avant le nom de domaine) | Déploiement automatique depuis GitHub, HTTPS, CDN. |
| Style | CSS de la maquette, repris tel quel | Fidélité exacte à la maquette, pas de framework CSS. |

Pas d'ORM, pas de bibliothèque d'interface : dépendances limitées à `next`, `react`, `@supabase/supabase-js`, `zod`, `server-only`.

Synchronisation Facebook : un jeton Apify ne surveille rien à lui seul. Une **tâche planifiée Apify** (acteur `apify/facebook-posts-scraper`, 2×/jour) collecte les nouvelles publications, puis un **webhook** appelle `POST /api/facebook/sync` (secret partagé) pour les importer dans Supabase ; un **cron Vercel** quotidien rattrape le dernier run réussi. Les photos Facebook, dont les URL expirent, sont copiées dans le bucket `photos`. Le détail est dans le README.

## 3. Pages publiques

| Adresse | Contenu | Source des données |
|---|---|---|
| `/` | Accueil, fidèle à la maquette : bannière liturgique, en-tête, infos flash, héros + prochaine messe, horaires de la semaine, accès rapide, mot du curé, actualité à la une + 3 annonces, 3 prochains rendez-vous, mouvements, dernier album, saint Joachim, don, nous trouver, pied de page, barre d'action mobile | toutes les tables |
| `/horaires` | Toutes les cartes d'horaires + prochaine messe | `horaire_groupes`, `horaires` |
| `/actualites`, `/actualites/[adresse]` | Liste et article | `articles` |
| `/annonces` | Annonces en cours | `annonces` |
| `/agenda` | Rendez-vous à venir | `evenements` |
| `/mouvements`, `/mouvements/[adresse]` | OPPJ, JEC, chorales, groupes de prière, CEB… | `mouvements` |
| `/photos`, `/photos/[adresse]` | Albums, mosaïque, visionneuse plein écran (clavier, balayage) | `albums`, `photos` |
| `/intention-de-messe` | Formulaire de demande de messe | écrit dans `intentions_messe` |
| `/don` | Usages du don et numéros officiels (affichés seulement s'ils sont saisis) | `parametres.don` |
| `/contact` | Adresse, secrétariat, téléphone, plan OpenStreetMap si coordonnées GPS, itinéraire | `parametres.paroisse` |
| `/[adresse]` | Pages de texte : `la-paroisse`, `sacrements`, `prier-saint-joachim`, `mentions-legales`, `confidentialite`, et toute page créée dans l'admin | `pages` |
| `/plan-du-site`, `/sitemap.xml`, `/robots.txt` | Référencement | |

Comportements repris de la maquette : calcul automatique du temps liturgique (couleur limitée à la bannière), prochaine messe recalculée chaque minute, carte « Aujourd'hui » surlignée, onglets des horaires sur mobile, en-tête qui se resserre, menu plein écran, apparitions au défilement, cadres à double filet, respect de « réduire les animations ». « Lectures du jour » renvoie vers AELF.

## 4. Espace d'administration (`/admin`)

Accès par **code PIN** (6 à 12 chiffres). Une session dure 12 heures.

| Rubrique | Ce qu'on peut faire |
|---|---|
| Infos flash | Messages défilants, date de fin automatique, activer / masquer |
| Annonces | Créer, modifier, dépublier, date de fin |
| Actualités | Article avec photo, résumé, texte mis en forme (intertitres, listes, gras, liens), « à la une » (un seul à la fois), brouillon / publié |
| Agenda | Rendez-vous (début, fin, lieu, description) |
| Horaires | Cartes (Dimanche, Semaine…) avec jours concernés, créneaux (heure ou libellé, messe ou non) |
| Photos | Albums ; envoi de dizaines de photos d'un coup depuis le téléphone ; légende, ordre, couverture, suppression |
| Mouvements | Fiche avec photo, rencontres, contact |
| Pages | Textes des pages fixes et nouvelles pages |
| Intentions de messe | Demandes reçues : nouvelles / traitées / archivées, appel en un clic, suppression |
| Facebook | Statut de la synchronisation Apify, lancement manuel, import du dernier run, dernières actualités et rendez-vous importés |
| Paramètres | Grande photo et thème de l'accueil, mot du curé + portrait, coordonnées, GPS, réseaux sociaux, textes et numéros de don, texte sur saint Joachim |

Chaque enregistrement met le site à jour immédiatement (invalidation du cache). Les formulaires valident côté serveur et affichent les erreurs champ par champ.

## 5. Modèle de données (schéma `public`)

| Table | Rôle | Champs principaux |
|---|---|---|
| `parametres` | Réglages par section (`paroisse`, `accueil`, `cure`, `saint`, `don`) | `cle`, `valeur jsonb` |
| `infos_flash` | Bandeau d'infos | `message`, `actif`, `date_fin`, `ordre` |
| `horaire_groupes` | Cartes d'horaires | `titre`, `sous_titre`, `jours smallint[]` (0 = dimanche), `ordre` |
| `horaires` | Créneaux | `groupe_id`, `heure`, `libelle`, `description`, `est_messe`, `ordre` |
| `annonces` | Annonces | `titre`, `texte`, `etiquette`, `date_fin`, `publie` |
| `articles` | Actualités | `slug`, `titre`, `resume`, `contenu`, `image_chemin`, `date_publication`, `publie`, `a_la_une` |
| `evenements` | Agenda | `titre`, `debut`, `fin`, `lieu`, `description`, `publie` |
| `mouvements` | Mouvements et groupes | `slug`, `nom`, `sous_titre`, `horaire`, `description`, `contact`, `image_chemin` |
| `albums` | Albums photo | `slug`, `titre`, `date_evenement` (facultative), `description`, `couverture_id`, `publie` |
| `photos` | Photos d'album | `album_id`, `chemin`, `largeur`, `hauteur`, `legende`, `ordre` |
| `pages` | Pages de texte | `slug`, `titre`, `introduction`, `contenu` |
| `intentions_messe` | Demandes du public | `nom`, `telephone`, `email`, `intention`, `date_souhaitee`, `statut` |
| `admin_tentatives` | Limitation des essais de PIN et des envois de formulaire | `cle`, `echecs`, `bloque_jusqua` |
| `synchronisations` | État de la dernière synchronisation Facebook (illisible publiquement) | `source`, `derniere_execution`, `statut`, `message`, `nb_articles`, `nb_evenements`, `dataset_id` |

Migrations : `supabase/migrations/`. Le contenu initial reprend la maquette (fictif, à remplacer).
Migration `20261216000006_facebook_sync.sql` : ajoute `source`, `source_id`, `source_url` sur `articles` et `evenements` (index unique partiel pour dédupliquer les imports) et crée la table `synchronisations`.

## 6. Stockage des photos

- Bucket `photos`, public en lecture, 10 Mo max par fichier, JPEG / WebP / PNG.
- Avant l'envoi, **le navigateur** réduit chaque photo à 2000 px (JPEG 82 %) et crée une miniature de 640 px. Effets : envoi rapide en 3G/4G, stockage économe (≈ 300 à 500 Ko par photo, soit 2000 à 3000 photos dans le 1 Go gratuit), suppression des métadonnées dont la **position GPS**.
- Le serveur délivre des **adresses d'envoi signées** à usage unique ; le navigateur dépose les fichiers directement dans Supabase (pas de limite de taille de Vercel).
- Chemins : `albums/<album>/<uuid>.jpg` + `-mini.jpg`, `site/<uuid>.jpg` pour les autres images.
- Exception : les premières photos fournies par la paroisse (décembre 2026) sont livrées avec le site dans `public/photos/<album>/` (déjà optimisées, sans métadonnées). Les lignes `photos` pointent vers `/photos/...` ; l'admin les gère comme les autres (légende, ordre, couverture, suppression de la ligne). Les photos ajoutées ensuite depuis l'admin vont dans Supabase Storage.
- Supprimer une photo, un album ou remplacer une image supprime aussi les fichiers.
- Les listes affichent les miniatures ; la grande image n'est chargée qu'à l'ouverture.

## 7. Sécurité

- **Dépôt public** : aucun secret dans le code. Tout passe par des variables d'environnement (`.env.example`).
- **PIN** : jamais stocké en clair. Seule son empreinte **scrypt** salée est dans `ADMIN_PIN_HASH` ; comparaison en temps constant.
- **Anti-force brute** : 5 essais ratés par appareil → blocage 15 min ; 30 essais ratés au total en 1 h → blocage général 30 min.
- **Session** : jeton signé HMAC-SHA256 (`ADMIN_SESSION_SECRET`), cookie `HttpOnly`, `Secure`, `SameSite=Strict`, 12 h. Changer le secret déconnecte tout le monde.
- **Double contrôle** : le proxy filtre `/admin`, et chaque page et chaque action serveur revérifie la session.
- **RLS activée sur toutes les tables** : le public (clé publique) ne peut que lire le contenu publié. Aucune règle d'écriture : seules les actions serveur, avec la clé secrète, écrivent. `intentions_messe` et `admin_tentatives` sont illisibles publiquement.
- Validation stricte côté serveur (types, longueurs, dates, chemins d'images, liste blanche des contenus modifiables).
- Texte mis en forme rendu sans HTML (pas d'injection de script) ; liens limités à https, mailto, tel.
- Formulaire public : champ piège anti-robots + 5 envois par heure et par appareil.
- En-têtes : `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `noindex` sur l'admin.

## 8. Déploiement

1. Supabase : schéma initial déjà appliqué au projet `saintjoachim` ; appliquer les migrations suivantes, dont `20261216000006_facebook_sync.sql` pour la synchronisation Facebook.
2. Vercel : importer le dépôt GitHub, renseigner les variables de `.env.example`, déployer.
3. Générer le PIN : `npm run pin:hash -- <code>` ; le secret de session : `npm run secret`.
4. Facebook : renseigner `APIFY_TOKEN`, lancer `npm run apify:setup -- --site https://paroisse-saint-joachim.vercel.app` (tâche planifiée, webhook et secrets), recopier les variables dans Vercel, redéployer, puis importer un premier dataset depuis `/admin/facebook`.
5. Plus tard : brancher le nom de domaine dans Vercel et mettre à jour `NEXT_PUBLIC_SITE_URL` (puis relancer `npm run apify:setup -- --site <nouvelle adresse>` pour le webhook).

## 9. Hors périmètre v1 / pistes

- Plusieurs comptes admin avec rôles (un seul PIN partagé en v1).
- Paiement des dons en ligne (les numéros sont affichés, aucun paiement sur le site).
- Envoi d'un e-mail au secrétariat à chaque intention de messe.
- Nettoyage automatique des images envoyées puis abandonnées avant enregistrement.
- Recherche, newsletter, lectures du jour intégrées.
