'use server'
import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { effacerEchecs, exigerAdmin, fermerSession, noterEchec, ouvrirSession, pinCorrect, blocageRestant, etatEmpreinte } from '@/lib/auth'
import { RESSOURCES, SLUGS_RESERVES } from '@/lib/ressources'
import { slugifier } from '@/lib/slug'
import { BUCKET, cheminMiniature, supabaseAdmin } from '@/lib/supabase'
import { MOTIF_IMAGE, MOTIF_STOCKAGE, valider } from '@/lib/validation'

export type EtatAction = { ok: boolean; message: string; erreurs?: Record<string, string> }

function rafraichirSite() { revalidatePath('/', 'layout') }

async function supprimerImages(chemins: (string | null | undefined)[]) {
  const liste = chemins.filter((c): c is string => !!c && MOTIF_STOCKAGE.test(c)).flatMap(c => [c, cheminMiniature(c)])
  if (!liste.length) return
  const { error } = await supabaseAdmin().storage.from(BUCKET).remove(liste)
  if (error) console.error('[images] suppression :', error.message)
}

// ---------------------------------------------------------------- Connexion

export async function connexion(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const pin = String(fd.get('pin') ?? '').trim()
  try {
    const attente = await blocageRestant()
    if (attente > 0) return { ok: false, message: `Trop d'essais. Réessayez dans ${attente} minute${attente > 1 ? 's' : ''}.` }
    if (etatEmpreinte() === 'invalide')
      return { ok: false, message: 'Le code ne peut pas être vérifié : la valeur ADMIN_PIN_HASH enregistrée dans Vercel n’est pas une empreinte valide. Créez-en une nouvelle ci-dessous.' }
    if (!/^\d{4,12}$/.test(pin) || !pinCorrect(pin)) {
      await noterEchec()
      await new Promise(r => setTimeout(r, 600))
      return { ok: false, message: 'Code incorrect.' }
    }
    await effacerEchecs()
    await ouvrirSession()
  } catch (e) {
    console.error('[connexion]', e)
    return { ok: false, message: 'Connexion impossible : la configuration du serveur est incomplète.' }
  }
  redirect('/admin')
}

export async function deconnexion() {
  await fermerSession()
  redirect('/admin/connexion')
}

// ---------------------------------------------------------------- Contenus génériques

async function slugLibre(table: string, base: string, pk: string, id: string | null): Promise<string> {
  const db = supabaseAdmin()
  for (let i = 1; i < 50; i++) {
    const s = i === 1 ? base : `${base}-${i}`
    if (table === 'pages' && SLUGS_RESERVES.includes(s)) continue
    let q = db.from(table).select(pk).eq('slug', s).limit(1)
    if (id) q = q.neq(pk, id)
    const { data } = await q
    if (!data?.length) return s
  }
  return `${base}-${randomUUID().slice(0, 6)}`
}

export async function sauverRessource(_: EtatAction, fd: FormData): Promise<EtatAction> {
  await exigerAdmin()
  const cle = String(fd.get('_cle') ?? '')
  const id = String(fd.get('_id') ?? '') || null
  const r = Object.hasOwn(RESSOURCES, cle) ? RESSOURCES[cle] : undefined
  if (!r) return { ok: false, message: 'Contenu inconnu.' }
  const v = valider(r, fd)
  if (!v.ok) return { ok: false, message: 'Merci de corriger les champs indiqués.', erreurs: v.erreurs }
  const valeurs = v.valeurs
  const db = supabaseAdmin()

  if (r.slugDepuis) {
    const voulu = valeurs.slug ? slugifier(String(valeurs.slug)) : slugifier(String(valeurs[r.slugDepuis] ?? ''))
    valeurs.slug = await slugLibre(r.table, voulu, r.pk, id)
  }
  if (r.table === 'articles') valeurs.mis_a_jour = new Date().toISOString()
  if (r.table === 'pages') valeurs.mis_a_jour = new Date().toISOString()

  let ancienneImage: string | null = null
  if (id && 'image_chemin' in valeurs) {
    const { data } = await db.from(r.table).select('image_chemin').eq(r.pk, id).maybeSingle()
    ancienneImage = (data as { image_chemin: string | null } | null)?.image_chemin ?? null
  }

  // Un seul article « à la une » à la fois.
  if (r.table === 'articles' && valeurs.a_la_une) {
    let q = db.from('articles').update({ a_la_une: false }).eq('a_la_une', true)
    if (id) q = q.neq('id', id)
    await q
  }

  const { data, error } = id
    ? await db.from(r.table).update(valeurs).eq(r.pk, id).select(r.pk).maybeSingle()
    : await db.from(r.table).insert(valeurs).select(r.pk).maybeSingle()
  if (error) {
    console.error('[sauver]', r.table, error.message)
    return { ok: false, message: error.code === '23505' ? 'Cette adresse de page est déjà utilisée.' : "L'enregistrement a échoué." }
  }
  if (!data) return { ok: false, message: 'Élément introuvable.' }
  if (ancienneImage && ancienneImage !== valeurs.image_chemin) await supprimerImages([ancienneImage])

  rafraichirSite()
  const nouvelId = String((data as Record<string, unknown>)[r.pk])
  if (!id && fd.get('_retour') !== 'reste') redirect(`/admin/${retourPour(cle)}${r.cle === 'albums' ? '/' + nouvelId : ''}?ok=1`)
  if (id && r.pk === 'slug' && nouvelId !== id) redirect(`/admin/pages/${nouvelId}?ok=1`)
  return { ok: true, message: 'Enregistré. Le site est à jour.' }
}

function retourPour(cle: string) {
  return cle === 'groupes' || cle === 'creneaux' ? 'horaires' : cle === 'albums' ? 'photos' : cle
}

export async function supprimerRessource(cle: string, id: string) {
  await exigerAdmin()
  const r = Object.hasOwn(RESSOURCES, cle) ? RESSOURCES[cle] : undefined
  if (!r) throw new Error('Contenu inconnu')
  const db = supabaseAdmin()
  const images: (string | null)[] = []
  if (r.champs.some(c => c.type === 'image')) {
    const { data } = await db.from(r.table).select('image_chemin').eq(r.pk, id).maybeSingle()
    images.push((data as { image_chemin: string | null } | null)?.image_chemin ?? null)
  }
  if (r.table === 'albums') {
    const { data } = await db.from('photos').select('chemin').eq('album_id', id)
    images.push(...(data ?? []).map(p => p.chemin as string))
  }
  const { error } = await db.from(r.table).delete().eq(r.pk, id)
  if (error) throw new Error(error.message)
  await supprimerImages(images)
  rafraichirSite()
  redirect(`/admin/${retourPour(cle)}?supprime=1`)
}

// ---------------------------------------------------------------- Paramètres

const CLES_PARAMETRES = {
  paroisse: ['nom', 'lieu', 'diocese', 'adresse', 'reperes', 'secretariat', 'telephone', 'email', 'lien_itineraire', 'latitude', 'longitude', 'facebook', 'whatsapp', 'youtube'],
  accueil: ['theme_label', 'titre', 'citation', 'image_chemin'],
  cure: ['texte', 'nom', 'fonction', 'image_chemin'],
  saint: ['texte', 'fete'],
  don: ['texte', 'usage_1', 'usage_2', 'usage_3', 'moyens'],
} as const

export async function sauverParametres(_: EtatAction, fd: FormData): Promise<EtatAction> {
  await exigerAdmin()
  const cle = String(fd.get('_cle') ?? '') as keyof typeof CLES_PARAMETRES
  const champs = Object.hasOwn(CLES_PARAMETRES, cle) ? CLES_PARAMETRES[cle] : undefined
  if (!champs) return { ok: false, message: 'Section inconnue.' }
  const valeur: Record<string, unknown> = {}
  const erreurs: Record<string, string> = {}
  for (const c of champs) {
    const brut = String(fd.get(c) ?? '').replace(/\r\n/g, '\n').trim()
    if (brut.length > 3000) { erreurs[c] = '3000 caractères maximum'; continue }
    if (c === 'image_chemin' && brut && !MOTIF_IMAGE.test(brut)) { erreurs[c] = 'Image invalide'; continue }
    if (['facebook', 'whatsapp', 'youtube', 'lien_itineraire'].includes(c) && brut && !/^https:\/\//.test(brut)) { erreurs[c] = 'Adresse commençant par https:// attendue'; continue }
    if (c === 'email' && brut && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brut)) { erreurs[c] = 'E-mail invalide'; continue }
    if ((c === 'latitude' || c === 'longitude') && brut && !/^-?\d{1,3}(\.\d+)?$/.test(brut)) { erreurs[c] = 'Nombre décimal attendu (ex. 5.3912)'; continue }
    if (c === 'moyens') {
      // Une ligne par moyen : Nom | numéro | titulaire
      valeur.moyens = brut.split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p[0])
        .slice(0, 12).map(([nom, numero = '', titulaire = '']) => ({ nom, numero, titulaire }))
      continue
    }
    valeur[c] = brut
  }
  if (Object.keys(erreurs).length) return { ok: false, message: 'Merci de corriger les champs indiqués.', erreurs }

  const db = supabaseAdmin()
  const { data: avant } = await db.from('parametres').select('valeur').eq('cle', cle).maybeSingle()
  const ancien = (avant?.valeur ?? {}) as Record<string, unknown>
  const { error } = await db.from('parametres').upsert({ cle, valeur: { ...ancien, ...valeur }, mis_a_jour: new Date().toISOString() })
  if (error) { console.error('[parametres]', error.message); return { ok: false, message: "L'enregistrement a échoué." } }
  if ('image_chemin' in valeur && ancien.image_chemin && ancien.image_chemin !== valeur.image_chemin)
    await supprimerImages([String(ancien.image_chemin)])
  rafraichirSite()
  return { ok: true, message: 'Enregistré. Le site est à jour.' }
}

// ---------------------------------------------------------------- Photos

export type EnvoiPrepare = { chemin: string; urlGrande: string; urlMini: string }

/** Crée des adresses d'envoi signées (valables 2 h) pour déposer les photos directement dans le stockage. */
export async function preparerEnvois(albumId: string | null, nombre: number): Promise<EnvoiPrepare[]> {
  await exigerAdmin()
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > 60) throw new Error('Nombre de photos invalide (60 maximum par envoi)')
  if (albumId !== null && !/^[0-9a-f-]{36}$/.test(albumId)) throw new Error('Album invalide')
  const dossier = albumId ? `albums/${albumId}` : 'site'
  const stock = supabaseAdmin().storage.from(BUCKET)
  const res: EnvoiPrepare[] = []
  for (let i = 0; i < nombre; i++) {
    const chemin = `${dossier}/${randomUUID()}.jpg`
    const [g, m] = await Promise.all([stock.createSignedUploadUrl(chemin), stock.createSignedUploadUrl(cheminMiniature(chemin))])
    if (g.error || m.error) throw new Error((g.error ?? m.error)!.message)
    res.push({ chemin, urlGrande: g.data.signedUrl, urlMini: m.data.signedUrl })
  }
  return res
}

export async function enregistrerPhotos(albumId: string, photos: { chemin: string; largeur: number; hauteur: number }[]) {
  await exigerAdmin()
  if (!/^[0-9a-f-]{36}$/.test(albumId)) throw new Error('Album invalide')
  const valides = photos.filter(p => MOTIF_STOCKAGE.test(p.chemin) && p.chemin.startsWith(`albums/${albumId}/`))
  if (!valides.length) return { ajoutees: 0 }
  const db = supabaseAdmin()
  const { data: der } = await db.from('photos').select('ordre').eq('album_id', albumId).order('ordre', { ascending: false }).limit(1)
  let ordre = (der?.[0]?.ordre as number | undefined) ?? 0
  const { error } = await db.from('photos').insert(valides.map(p => ({
    album_id: albumId, chemin: p.chemin, ordre: ++ordre,
    largeur: Number.isInteger(p.largeur) ? p.largeur : null, hauteur: Number.isInteger(p.hauteur) ? p.hauteur : null,
  })))
  if (error) throw new Error(error.message)
  rafraichirSite()
  return { ajoutees: valides.length }
}

export async function modifierLegende(id: string, legende: string) {
  await exigerAdmin()
  const { error } = await supabaseAdmin().from('photos').update({ legende: legende.trim().slice(0, 300) || null }).eq('id', id)
  if (error) throw new Error(error.message)
  rafraichirSite()
}

export async function supprimerPhoto(id: string) {
  await exigerAdmin()
  const db = supabaseAdmin()
  const { data } = await db.from('photos').select('chemin').eq('id', id).maybeSingle()
  const { error } = await db.from('photos').delete().eq('id', id)
  if (error) throw new Error(error.message)
  await supprimerImages([data?.chemin as string | undefined])
  rafraichirSite()
}

export async function definirCouverture(albumId: string, photoId: string) {
  await exigerAdmin()
  const { error } = await supabaseAdmin().from('albums').update({ couverture_id: photoId }).eq('id', albumId)
  if (error) throw new Error(error.message)
  rafraichirSite()
}

export async function deplacerPhoto(albumId: string, photoId: string, sens: -1 | 1) {
  await exigerAdmin()
  const db = supabaseAdmin()
  const { data } = await db.from('photos').select('id, ordre').eq('album_id', albumId).order('ordre').order('cree_le')
  const liste = (data ?? []) as { id: string; ordre: number }[]
  const i = liste.findIndex(p => p.id === photoId), j = i + sens
  if (i < 0 || j < 0 || j >= liste.length) return
  ;[liste[i], liste[j]] = [liste[j], liste[i]]
  await Promise.all(liste.map((p, k) => p.ordre === k + 1 ? null : db.from('photos').update({ ordre: k + 1 }).eq('id', p.id)))
  rafraichirSite()
}

// ---------------------------------------------------------------- Intentions de messe

export async function changerStatutIntention(id: string, statut: 'nouvelle' | 'traitee' | 'archivee') {
  await exigerAdmin()
  if (!['nouvelle', 'traitee', 'archivee'].includes(statut)) throw new Error('Statut invalide')
  const { error } = await supabaseAdmin().from('intentions_messe').update({ statut }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/admin', 'layout')
}

export async function supprimerIntention(id: string) {
  await exigerAdmin()
  const { error } = await supabaseAdmin().from('intentions_messe').delete().eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/admin', 'layout')
}
