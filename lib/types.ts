export type ParamParoisse = {
  nom: string; lieu: string; diocese: string; adresse: string; reperes: string
  secretariat: string; telephone: string; email: string; lien_itineraire: string
  latitude: string; longitude: string; facebook: string; whatsapp: string; youtube: string
}
export type ParamAccueil = { theme_label: string; titre: string; citation: string; image_chemin: string }
export type ParamCure = { texte: string; nom: string; fonction: string; image_chemin: string }
export type ParamSaint = { texte: string; fete: string }
export type MoyenDon = { nom: string; numero: string; titulaire: string }
export type ParamDon = { texte: string; usage_1: string; usage_2: string; usage_3: string; moyens: MoyenDon[] }

export type Parametres = {
  paroisse: ParamParoisse; accueil: ParamAccueil; cure: ParamCure; saint: ParamSaint; don: ParamDon
}

export type InfoFlash = { id: string; message: string; lien: string | null; actif: boolean; date_fin: string | null; ordre: number }
export type Horaire = {
  id: string; groupe_id: string; heure: string | null; libelle: string | null
  description: string; est_messe: boolean; ordre: number
}
export type HoraireGroupe = {
  id: string; titre: string; sous_titre: string | null; jours: number[]; ordre: number; horaires: Horaire[]
}
export type Annonce = {
  id: string; titre: string; texte: string | null; etiquette: string; date_fin: string | null; publie: boolean; ordre: number
}
export type Article = {
  id: string; slug: string; titre: string; resume: string | null; contenu: string | null; categorie: string
  auteur: string; image_chemin: string | null; date_publication: string; publie: boolean; a_la_une: boolean
  source?: string; source_id?: string | null; source_url?: string | null
}
export type Evenement = {
  id: string; titre: string; debut: string; fin: string | null; lieu: string | null; description: string | null; publie: boolean
  source?: string; source_id?: string | null; source_url?: string | null
}
export type Synchronisation = {
  source: string; derniere_execution: string | null; statut: string; message: string | null
  nb_articles: number; nb_evenements: number; dataset_id: string | null; mis_a_jour: string
}
export type Mouvement = {
  id: string; slug: string; nom: string; sous_titre: string | null; horaire: string | null; description: string | null
  contact: string | null; image_chemin: string | null; ordre: number; publie: boolean
}
export type Photo = {
  id: string; album_id: string; chemin: string; largeur: number | null; hauteur: number | null; legende: string | null; ordre: number
}
export type Album = {
  id: string; slug: string; titre: string; date_evenement: string | null; description: string | null
  publie: boolean; couverture_id: string | null
}
export type AlbumAvecPhotos = Album & { photos: Photo[]; nb_photos: number }
export type Page = { slug: string; titre: string; introduction: string | null; contenu: string | null; mis_a_jour: string }
export type IntentionMesse = {
  id: string; nom: string; telephone: string; email: string | null; intention: string
  date_souhaitee: string | null; messe_souhaitee: string | null; statut: 'nouvelle' | 'traitee' | 'archivee'; cree_le: string
}
