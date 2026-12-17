import 'server-only'
import { supabaseConfigure, supabasePublic } from './supabase'
import { PARAMETRES_DEFAUT } from './defauts'
import type {
  Album, AlbumAvecPhotos, Annonce, Article, Evenement, HoraireGroupe, InfoFlash, Mouvement, Page, Parametres, Photo,
} from './types'

// Lecture du contenu public. En cas d'erreur, on journalise et on renvoie une valeur vide
// pour que le site reste affichable.
async function lire<T>(nom: string, defaut: T, f: () => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  if (!supabaseConfigure()) return defaut
  try {
    const { data, error } = await f()
    if (error) { console.error(`[data] ${nom} :`, error.message); return defaut }
    return (data as T) ?? defaut
  } catch (e) {
    console.error(`[data] ${nom} :`, e)
    return defaut
  }
}

const aujourdhui = () => new Date().toISOString().slice(0, 10)

export async function getParametres(): Promise<Parametres> {
  const lignes = await lire<{ cle: keyof Parametres; valeur: Record<string, unknown> }[]>('parametres', [], () =>
    supabasePublic().from('parametres').select('cle, valeur'))
  const p = structuredClone(PARAMETRES_DEFAUT)
  for (const l of lignes) {
    if (l.cle in p) Object.assign(p[l.cle] as object, Object.fromEntries(Object.entries(l.valeur).filter(([, v]) => v !== null)))
  }
  if (!Array.isArray(p.don.moyens)) p.don.moyens = []
  return p
}

export function getInfosFlash() {
  return lire<InfoFlash[]>('infos_flash', [], () =>
    supabasePublic().from('infos_flash').select('*').order('ordre').order('cree_le', { ascending: false }))
}

export async function getHoraires(): Promise<HoraireGroupe[]> {
  const groupes = await lire<HoraireGroupe[]>('horaires', [], () =>
    supabasePublic().from('horaire_groupes').select('*, horaires(*)').order('ordre'))
  for (const g of groupes) g.horaires = [...(g.horaires ?? [])].sort((a, b) => a.ordre - b.ordre || String(a.heure).localeCompare(String(b.heure)))
  return groupes
}

export function getAnnonces(limite = 20) {
  const j = aujourdhui()
  return lire<Annonce[]>('annonces', [], () =>
    supabasePublic().from('annonces').select('*').or(`date_fin.is.null,date_fin.gte.${j}`)
      .order('ordre').order('cree_le', { ascending: false }).limit(limite))
}

export function getArticles(limite = 50) {
  return lire<Article[]>('articles', [], () =>
    supabasePublic().from('articles').select('*').order('date_publication', { ascending: false }).order('cree_le', { ascending: false }).limit(limite))
}

export async function getArticleALaUne(): Promise<Article | null> {
  const r = await lire<Article[]>('article à la une', [], () =>
    supabasePublic().from('articles').select('*').order('a_la_une', { ascending: false })
      .order('date_publication', { ascending: false }).limit(1))
  return r[0] ?? null
}

export async function getArticle(slug: string): Promise<Article | null> {
  const r = await lire<Article[]>('article', [], () => supabasePublic().from('articles').select('*').eq('slug', slug).limit(1))
  return r[0] ?? null
}

export function getEvenementsAVenir(limite = 50) {
  const depuis = new Date(Date.now() - 6 * 3600e3).toISOString()
  return lire<Evenement[]>('evenements', [], () =>
    supabasePublic().from('evenements').select('*').or(`debut.gte."${depuis}",fin.gte."${depuis}"`).order('debut').limit(limite))
}

export function getEvenementsPasses(limite = 20) {
  const maintenant = new Date().toISOString()
  return lire<Evenement[]>('evenements passés', [], () =>
    supabasePublic().from('evenements').select('*').lt('debut', maintenant).order('debut', { ascending: false }).limit(limite))
}

export function getMouvements() {
  return lire<Mouvement[]>('mouvements', [], () => supabasePublic().from('mouvements').select('*').order('ordre').order('nom'))
}

export async function getMouvement(slug: string): Promise<Mouvement | null> {
  const r = await lire<Mouvement[]>('mouvement', [], () => supabasePublic().from('mouvements').select('*').eq('slug', slug).limit(1))
  return r[0] ?? null
}

type AlbumBrut = Album & { photos: Photo[] }
function avecPhotos(a: AlbumBrut): AlbumAvecPhotos {
  const photos = [...(a.photos ?? [])].sort((x, y) => x.ordre - y.ordre || x.chemin.localeCompare(y.chemin))
  if (a.couverture_id) {
    const i = photos.findIndex(p => p.id === a.couverture_id)
    if (i > 0) photos.unshift(...photos.splice(i, 1))
  }
  return { ...a, photos, nb_photos: photos.length }
}

export async function getAlbums(): Promise<AlbumAvecPhotos[]> {
  const r = await lire<AlbumBrut[]>('albums', [], () =>
    supabasePublic().from('albums').select('*, photos!photos_album_id_fkey(*)').order('date_evenement', { ascending: false, nullsFirst: false }).order('cree_le', { ascending: false }))
  return r.map(avecPhotos)
}

export async function getDernierAlbum(): Promise<AlbumAvecPhotos | null> {
  const albums = await getAlbums()
  return albums.find(a => a.nb_photos > 0) ?? null
}

export async function getAlbum(slug: string): Promise<AlbumAvecPhotos | null> {
  const r = await lire<AlbumBrut[]>('album', [], () => supabasePublic().from('albums').select('*, photos!photos_album_id_fkey(*)').eq('slug', slug).limit(1))
  return r[0] ? avecPhotos(r[0]) : null
}

export async function getPage(slug: string): Promise<Page | null> {
  const r = await lire<Page[]>('page', [], () => supabasePublic().from('pages').select('*').eq('slug', slug).limit(1))
  return r[0] ?? null
}

export function getPages() {
  return lire<Page[]>('pages', [], () => supabasePublic().from('pages').select('slug, titre, mis_a_jour').order('titre'))
}
