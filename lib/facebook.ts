import { slugifier } from './slug'

// Transformations pures des publications Facebook renvoyées par Apify,
// sans accès réseau ni base : faciles à tester et à faire évoluer.

export type MediaFacebook = {
  __typename?: string
  is_playable?: boolean
  thumbnail?: string | null
  image?: { uri?: string | null; width?: number | null; height?: number | null } | null
}

export type PostFacebook = {
  postId?: string | number
  time?: string
  url?: string
  text?: string | null
  media?: MediaFacebook[] | null
  pageName?: string
  facebookUrl?: string
}

export type PostAnalyse = {
  postId: string
  dateIso: string
  datePublication: string
  titre: string
  slugBase: string
  resume: string | null
  contenu: string | null
  texte: string
  sourceUrl: string | null
  imageUrl: string | null
}

const sansAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function nettoyerTexte(brut: unknown): string {
  if (typeof brut !== 'string') return ''
  return brut
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 30000)
}

/** La ligne contient-elle autre chose que des emojis, hashtags ou liens ? */
function contientDuTexte(ligne: string): boolean {
  const reste = ligne
    .replace(/https?:\/\/\S+/g, '')
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
  return /[\p{L}\p{N}]/u.test(reste)
}

function dateLisible(dateIso: string): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(dateIso))
}

function construireTitre(texte: string, dateIso: string): string {
  const ligne = texte.split('\n').map(l => l.trim()).find(l => l && contientDuTexte(l)) ?? ''
  let titre = ligne.replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s+/g, ' ').trim()
  if (!titre) return `Publication Facebook du ${dateLisible(dateIso)}`
  if (titre.length > 120) {
    const coupe = titre.slice(0, 120)
    const espace = coupe.lastIndexOf(' ')
    titre = (espace > 60 ? coupe.slice(0, espace) : coupe).trimEnd() + '…'
  }
  return titre
}

function construireResume(texte: string, titre: string): string | null {
  let lignes = texte.split('\n').map(l => l.trim()).filter(Boolean)
  if (lignes.length) {
    const debut = titre.replace(/…$/, '').slice(0, 30)
    const premiere = lignes[0].replace(/^[^\p{L}\p{N}]+/u, '')
    if (debut && premiere.startsWith(debut)) lignes = lignes.slice(1)
  }
  const sans = lignes.join(' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!sans) return null
  if (sans.length <= 240) return sans
  const coupe = sans.slice(0, 240)
  const espace = coupe.lastIndexOf(' ')
  return (espace > 120 ? coupe.slice(0, espace) : coupe).trimEnd() + '…'
}

/** Transforme les liens bruts en liens markdown acceptés par TexteRiche. */
function lierUrls(ligne: string): string {
  return ligne.replace(/https?:\/\/[^\s<>()]+/g, (brut) => {
    const url = brut.replace(/[.,;:!?»]+$/u, '')
    if (!url) return brut
    const suffixe = brut.slice(url.length)
    let libelle = url
    try {
      const u = new URL(url)
      libelle = u.hostname.replace(/^www\./, '') + (u.pathname.length > 1 || u.search ? '…' : '')
    } catch { /* garde l'url telle quelle */ }
    return `[${libelle}](${url})${suffixe}`
  })
}

function construireContenu(texte: string): string | null {
  if (!texte) return null
  return texte.split('\n').map(lierUrls).join('\n').slice(0, 30000)
}

export function choisirImage(post: PostFacebook): string | null {
  const medias = Array.isArray(post.media) ? post.media : []
  for (const m of medias) {
    if (!m || typeof m !== 'object') continue
    const url = m.image?.uri || m.thumbnail
    if (typeof url === 'string' && /^https:\/\//i.test(url)) return url
  }
  return null
}

export function analyserPost(post: PostFacebook): PostAnalyse | null {
  if (!post || typeof post !== 'object') return null
  const postId = String(post.postId ?? '').replace(/[^0-9A-Za-z_-]/g, '')
  if (!postId) return null
  const d = new Date(String(post.time ?? ''))
  if (Number.isNaN(d.getTime())) return null
  const dateIso = d.toISOString()
  const texte = nettoyerTexte(post.text)
  const imageUrl = choisirImage(post)
  if (!texte && !imageUrl) return null
  const titre = construireTitre(texte, dateIso)
  const slugBase = slugifier(titre).slice(0, 58).replace(/-+$/g, '') || 'actualite'
  let sourceUrl: string | null = null
  if (typeof post.url === 'string' && /^https:\/\/(www\.|m\.|web\.)?facebook\.com\//i.test(post.url)) sourceUrl = post.url
  return {
    postId, dateIso, datePublication: dateIso.slice(0, 10), titre, slugBase,
    resume: construireResume(texte, titre), contenu: construireContenu(texte), texte, sourceUrl, imageUrl,
  }
}

const MOIS: Record<string, number> = {
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6,
  juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
}
const NOMS_MOIS = Object.keys(MOIS).join('|')

export function normaliserHashtags(valeur?: string): string[] {
  const defaut = ['#agenda']
  if (!valeur?.trim()) return defaut
  const liste = valeur.split(/[,\s]+/)
    .map(h => sansAccents(h.trim()).toLowerCase())
    .filter(Boolean)
    .map(h => (h.startsWith('#') ? h : `#${h}`))
  return liste.length ? [...new Set(liste)] : defaut
}

export type EvenementExtrait = { titre: string; debut: string; description: string }

function dateValide(annee: number, mois: number, jour: number): boolean {
  const d = new Date(Date.UTC(annee, mois - 1, jour))
  return d.getUTCFullYear() === annee && d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour
}

/**
 * Crée un rendez-vous d'agenda à partir d'un post qui contient un hashtag
 * d'agenda (par défaut #agenda) et une date + une heure lisibles.
 * Exemples reconnus : « #agenda 24/12/2026 à 18h30 », « #agenda 5 janvier 2027 à 9 h ».
 */
export function extraireEvenement(
  post: PostFacebook, analyse: PostAnalyse, hashtags: string[], maintenant = new Date(),
): EvenementExtrait | null {
  const texte = sansAccents(analyse.texte).toLowerCase()
  if (!texte || !hashtags.some(h => texte.includes(sansAccents(h).toLowerCase()))) return null

  let annee: number, mois: number, jour: number
  const iso = texte.match(/(?:^|\D)(\d{4})-(\d{2})-(\d{2})(?!\d)/)
  const numerique = texte.match(/(?:^|\D)(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})(?!\d)/)
  const nommeAnnee = texte.match(new RegExp(`(?:^|\\D)(\\d{1,2})(?:er)?\\s+(${NOMS_MOIS})\\s+(\\d{4})`))
  const nommeSansAnnee = texte.match(new RegExp(`(?:^|\\D)(\\d{1,2})(?:er)?\\s+(${NOMS_MOIS})\\b`))

  if (numerique) {
    jour = Number(numerique[1]); mois = Number(numerique[2]); annee = Number(numerique[3])
  } else if (nommeAnnee) {
    jour = Number(nommeAnnee[1]); mois = MOIS[nommeAnnee[2]]; annee = Number(nommeAnnee[3])
  } else if (iso) {
    annee = Number(iso[1]); mois = Number(iso[2]); jour = Number(iso[3])
  } else if (nommeSansAnnee) {
    jour = Number(nommeSansAnnee[1]); mois = MOIS[nommeSansAnnee[2]]; annee = maintenant.getUTCFullYear()
    const essai = Date.UTC(annee, mois - 1, jour)
    if (essai + 86400e3 < maintenant.getTime()) annee += 1
  } else return null

  if (!(annee >= 2000 && annee <= 2100) || !dateValide(annee, mois, jour)) return null

  const heureMatch = texte.match(/(?:^|\D)(\d{1,2})\s*(?:h|:)\s*(\d{2})?(?!\d)/)
  if (!heureMatch) return null
  const heures = Number(heureMatch[1])
  const minutes = Number(heureMatch[2] ?? 0)
  if (heures > 23 || minutes > 59) return null

  const debutMs = Date.UTC(annee, mois - 1, jour, heures, minutes)
  // Un rendez-vous déjà passé depuis plus de 12 h n'est pas ajouté à l'agenda.
  if (debutMs < maintenant.getTime() - 12 * 3600e3) return null

  return {
    titre: analyse.titre.slice(0, 200),
    debut: new Date(debutMs).toISOString(),
    description: analyse.texte.slice(0, 2000),
  }
}
