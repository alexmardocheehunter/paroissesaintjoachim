// Description des contenus modifiables dans l'admin. Sert à la fois aux formulaires,
// aux listes et à la validation côté serveur.

export type TypeChamp = 'texte' | 'long' | 'riche' | 'date' | 'dateheure' | 'case' | 'nombre' | 'image' | 'jours' | 'heure' | 'cache' | 'lien'

export type Champ = {
  nom: string
  label: string
  type: TypeChamp
  requis?: boolean
  aide?: string
  max?: number
  defaut?: string | number | boolean
}

export type Ressource = {
  cle: string
  table: string
  pk: 'id' | 'slug'
  titre: string
  singulier: string
  feminin?: boolean
  champs: Champ[]
  liste: string[]               // champs affichés dans la liste
  ordre: { col: string; asc: boolean }[]
  slugDepuis?: string           // champ à partir duquel générer le slug
  aide?: string
}

const AIDE_RICHE = 'Ligne vide = nouveau paragraphe. « ## Titre » = intertitre. « - » en début de ligne = liste. **gras**. [texte](https://lien).'

export const RESSOURCES: Record<string, Ressource> = {
  flash: {
    cle: 'flash', table: 'infos_flash', pk: 'id', titre: 'Infos flash', singulier: 'info flash', feminin: true,
    aide: 'Messages courts qui défilent en haut de toutes les pages (changement d’horaire, fermeture du secrétariat…).',
    champs: [
      { nom: 'message', label: 'Message', type: 'long', requis: true, max: 300 },
      { nom: 'lien', label: 'Lien « En savoir plus »', type: 'lien', max: 300, aide: 'Facultatif. Une page du site (ex. /actualites/mon-article) ou une adresse https://.' },
      { nom: 'date_fin', label: 'Masquer après le', type: 'date', aide: 'Facultatif. Le message disparaît automatiquement après cette date.' },
      { nom: 'ordre', label: 'Ordre', type: 'nombre', defaut: 0 },
      { nom: 'actif', label: 'Afficher sur le site', type: 'case', defaut: true },
    ],
    liste: ['message', 'date_fin', 'actif'], ordre: [{ col: 'ordre', asc: true }, { col: 'cree_le', asc: false }],
  },
  annonces: {
    cle: 'annonces', table: 'annonces', pk: 'id', titre: 'Annonces', singulier: 'annonce', feminin: true,
    aide: 'Annonces de la semaine (les trois premières apparaissent sur l’accueil).',
    champs: [
      { nom: 'titre', label: 'Titre', type: 'texte', requis: true, max: 140 },
      { nom: 'texte', label: 'Texte', type: 'long', max: 1000 },
      { nom: 'etiquette', label: 'Étiquette', type: 'texte', max: 60, defaut: 'Annonce', aide: 'Ex. « Annonce », « Carnet », « Annonce · jusqu’au 13 déc. »' },
      { nom: 'date_fin', label: 'Masquer après le', type: 'date', aide: 'Facultatif.' },
      { nom: 'ordre', label: 'Ordre', type: 'nombre', defaut: 0 },
      { nom: 'publie', label: 'Publiée', type: 'case', defaut: true },
    ],
    liste: ['titre', 'etiquette', 'date_fin', 'publie'], ordre: [{ col: 'ordre', asc: true }, { col: 'cree_le', asc: false }],
  },
  actualites: {
    cle: 'actualites', table: 'articles', pk: 'id', titre: 'Actualités', singulier: 'actualité', feminin: true,
    champs: [
      { nom: 'titre', label: 'Titre', type: 'texte', requis: true, max: 200 },
      { nom: 'resume', label: 'Résumé', type: 'long', max: 400, aide: 'Deux ou trois phrases, affichées dans les listes.' },
      { nom: 'contenu', label: 'Texte de l’article', type: 'riche', max: 30000, aide: AIDE_RICHE },
      { nom: 'image_chemin', label: 'Photo principale', type: 'image' },
      { nom: 'categorie', label: 'Rubrique', type: 'texte', max: 60, defaut: 'Vie paroissiale' },
      { nom: 'auteur', label: 'Auteur', type: 'texte', max: 80, defaut: 'Rédaction paroissiale' },
      { nom: 'date_publication', label: 'Date', type: 'date', requis: true },
      { nom: 'a_la_une', label: 'À la une sur l’accueil', type: 'case', defaut: false },
      { nom: 'publie', label: 'Publiée', type: 'case', defaut: true },
      { nom: 'slug', label: 'Adresse de la page', type: 'texte', max: 80, aide: 'Laissez vide pour la générer depuis le titre.' },
    ],
    liste: ['titre', 'date_publication', 'a_la_une', 'publie'], ordre: [{ col: 'date_publication', asc: false }, { col: 'cree_le', asc: false }],
    slugDepuis: 'titre',
  },
  agenda: {
    cle: 'agenda', table: 'evenements', pk: 'id', titre: 'Agenda', singulier: 'événement',
    champs: [
      { nom: 'titre', label: 'Titre', type: 'texte', requis: true, max: 200 },
      { nom: 'debut', label: 'Début', type: 'dateheure', requis: true, aide: 'Heure d’Abidjan.' },
      { nom: 'fin', label: 'Fin', type: 'dateheure', aide: 'Facultatif.' },
      { nom: 'lieu', label: 'Lieu', type: 'texte', max: 120 },
      { nom: 'description', label: 'Description', type: 'long', max: 2000 },
      { nom: 'publie', label: 'Publié', type: 'case', defaut: true },
    ],
    liste: ['titre', 'debut', 'lieu', 'publie'], ordre: [{ col: 'debut', asc: false }],
  },
  groupes: {
    cle: 'groupes', table: 'horaire_groupes', pk: 'id', titre: 'Horaires', singulier: 'carte d’horaires', feminin: true,
    champs: [
      { nom: 'titre', label: 'Titre', type: 'texte', requis: true, max: 80, aide: 'Ex. « Dimanche », « Lundi au vendredi »' },
      { nom: 'sous_titre', label: 'Sous-titre', type: 'texte', max: 80, aide: 'Ex. « Église paroissiale »' },
      { nom: 'jours', label: 'Jours concernés', type: 'jours', aide: 'Sert à surligner « Aujourd’hui » et à calculer la prochaine messe. Aucun jour pour une carte « Confessions ».' },
      { nom: 'ordre', label: 'Ordre', type: 'nombre', defaut: 0 },
    ],
    liste: ['titre', 'sous_titre'], ordre: [{ col: 'ordre', asc: true }],
  },
  creneaux: {
    cle: 'creneaux', table: 'horaires', pk: 'id', titre: 'Créneaux', singulier: 'créneau',
    champs: [
      { nom: 'groupe_id', label: 'Carte', type: 'cache', requis: true },
      { nom: 'heure', label: 'Heure', type: 'heure', aide: 'Laissez vide si vous écrivez un libellé (ex. « Jeudi »).' },
      { nom: 'libelle', label: 'Libellé à la place de l’heure', type: 'texte', max: 30 },
      { nom: 'description', label: 'Description', type: 'texte', requis: true, max: 120, aide: 'Ex. « Messe des familles »' },
      { nom: 'est_messe', label: 'C’est une messe (compte pour « prochaine messe »)', type: 'case', defaut: true },
      { nom: 'ordre', label: 'Ordre', type: 'nombre', defaut: 0 },
    ],
    liste: ['heure', 'libelle', 'description'], ordre: [{ col: 'ordre', asc: true }],
  },
  mouvements: {
    cle: 'mouvements', table: 'mouvements', pk: 'id', titre: 'Mouvements', singulier: 'mouvement',
    champs: [
      { nom: 'nom', label: 'Nom', type: 'texte', requis: true, max: 100 },
      { nom: 'sous_titre', label: 'Sous-titre', type: 'texte', max: 120, aide: 'Ex. « Jeunesse étudiante catholique »' },
      { nom: 'horaire', label: 'Rencontres', type: 'texte', max: 120, aide: 'Ex. « Samedi 16 h »' },
      { nom: 'description', label: 'Présentation', type: 'riche', max: 10000, aide: AIDE_RICHE },
      { nom: 'contact', label: 'Contact', type: 'texte', max: 160 },
      { nom: 'image_chemin', label: 'Photo', type: 'image' },
      { nom: 'ordre', label: 'Ordre', type: 'nombre', defaut: 0 },
      { nom: 'publie', label: 'Publié', type: 'case', defaut: true },
      { nom: 'slug', label: 'Adresse de la page', type: 'texte', max: 80, aide: 'Laissez vide pour la générer depuis le nom.' },
    ],
    liste: ['nom', 'horaire', 'publie'], ordre: [{ col: 'ordre', asc: true }, { col: 'nom', asc: true }],
    slugDepuis: 'nom',
  },
  albums: {
    cle: 'albums', table: 'albums', pk: 'id', titre: 'Albums photo', singulier: 'album',
    champs: [
      { nom: 'titre', label: 'Titre', type: 'texte', requis: true, max: 200 },
      { nom: 'date_evenement', label: 'Date de l’événement', type: 'date', aide: 'Facultatif.' },
      { nom: 'description', label: 'Description', type: 'long', max: 1000 },
      { nom: 'publie', label: 'Publié', type: 'case', defaut: true },
      { nom: 'slug', label: 'Adresse de la page', type: 'texte', max: 80, aide: 'Laissez vide pour la générer depuis le titre.' },
    ],
    liste: ['titre', 'date_evenement', 'publie'], ordre: [{ col: 'date_evenement', asc: false }],
    slugDepuis: 'titre',
  },
  pages: {
    cle: 'pages', table: 'pages', pk: 'slug', titre: 'Pages', singulier: 'page', feminin: true,
    aide: 'Pages de texte : La paroisse, Sacrements, Prier saint Joachim, Mentions légales, Confidentialité…',
    champs: [
      { nom: 'titre', label: 'Titre', type: 'texte', requis: true, max: 120 },
      { nom: 'introduction', label: 'Introduction', type: 'long', max: 500 },
      { nom: 'contenu', label: 'Contenu', type: 'riche', max: 30000, aide: AIDE_RICHE },
      { nom: 'slug', label: 'Adresse de la page', type: 'texte', max: 80, aide: 'Ex. « sacrements » donne /sacrements. Laissez vide pour la générer depuis le titre.' },
    ],
    liste: ['titre', 'slug'], ordre: [{ col: 'titre', asc: true }],
    slugDepuis: 'titre',
  },
}

/** Adresses réservées par le site : une page libre ne peut pas les prendre. */
export const SLUGS_RESERVES = ['admin', 'actualites', 'annonces', 'agenda', 'horaires', 'mouvements', 'photos', 'intention-de-messe', 'don', 'contact', 'plan-du-site', 'sitemap', 'robots', 'api']

/** Contenus gérés par les pages d'admin génériques (liste / nouveau / modifier). */
export const GENERIQUES = ['flash', 'annonces', 'actualites', 'agenda', 'mouvements', 'pages']
