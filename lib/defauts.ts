import type { Parametres } from './types'

/** Valeurs affichées si un paramètre manque en base (site jamais vide). */
export const PARAMETRES_DEFAUT: Parametres = {
  paroisse: {
    nom: 'Paroisse Saint Joachim', lieu: 'Angré Extension', diocese: "Archidiocèse d'Abidjan",
    adresse: 'Angré Extension, Cocody, Abidjan', reperes: '', secretariat: '', telephone: '', email: '',
    lien_itineraire: '', latitude: '', longitude: '', facebook: '', whatsapp: '', youtube: '',
  },
  accueil: { theme_label: '', titre: 'Paroisse Saint Joachim', citation: '', image_chemin: '' },
  cure: { texte: '', nom: '', fonction: 'Curé de la paroisse Saint Joachim', image_chemin: '' },
  saint: { texte: '', fete: '' },
  don: { texte: '', usage_1: '', usage_2: '', usage_3: '', moyens: [] },
}
