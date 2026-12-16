import 'server-only'
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { revalidatePath } from 'next/cache'
import {
  analyserPost, extraireEvenement, normaliserHashtags,
  type EvenementExtrait, type PostAnalyse, type PostFacebook,
} from './facebook'
import { BUCKET, cheminMiniature, supabaseAdmin } from './supabase'

// Synchronisation Facebook : Apify collecte les publications de la page,
// ce module copie les nouvelles dans Supabase (articles + Agenda).

const APIFY_BASE = 'https://api.apify.com/v2'
const SOURCE = 'facebook'
const ACTEUR_DEFAUT = 'apify~facebook-posts-scraper'
const PAGE_DEFAUT = 'https://www.facebook.com/DieuBatit'
const ID_VALIDE = /^[A-Za-z0-9_-]{4,64}$/
const ACTEUR_VALIDE = /^[A-Za-z0-9~._-]{3,120}$/
const UA = 'Mozilla/5.0 (compatible; ParoisseSaintJoachimBot/1.0)'

type Db = SupabaseClient

class ErreurConfiguration extends Error {}

type RunApify = {
  id: string
  status: string
  defaultDatasetId?: string | null
  actId?: string
  actorTaskId?: string | null
}

export type ResultatSynchronisation = {
  ok: boolean
  statut: 'ok' | 'en_cours' | 'deja' | 'vide' | 'erreur'
  message: string
  articles: number
  evenements: number
  dataset_id?: string | null
  run_id?: string
}

function env(nom: string): string | undefined {
  const v = process.env[nom]?.trim()
  return v || undefined
}

function lireConfig() {
  const limite = Number(env('FACEBOOK_RESULTS_LIMIT') ?? 15)
  return {
    token: env('APIFY_TOKEN'),
    taskId: env('APIFY_FACEBOOK_TASK_ID'),
    actorId: env('APIFY_FACEBOOK_ACTOR_ID') ?? ACTEUR_DEFAUT,
    pageUrl: env('FACEBOOK_PAGE_URL') ?? PAGE_DEFAUT,
    limiteRun: Number.isInteger(limite) && limite >= 1 && limite <= 100 ? limite : 15,
    onlyPostsNewerThan: env('FACEBOOK_ONLY_POSTS_NEWER_THAN') ?? '3 days',
    autoPublier: env('FACEBOOK_AUTO_PUBLISH') !== 'false',
    hashtags: normaliserHashtags(env('FACEBOOK_EVENT_HASHTAGS')),
    categorie: (env('FACEBOOK_CATEGORIE') ?? 'Vie paroissiale').slice(0, 60),
    auteur: (env('FACEBOOK_AUTEUR') ?? 'Paroisse Saint Joachim').slice(0, 80),
  }
}

/** Résumé sans secret de la configuration, pour la page d'administration. */
export function etatConfigurationFacebook() {
  const c = lireConfig()
  return {
    apify: Boolean(c.token),
    tache: Boolean(c.taskId),
    page: c.pageUrl,
    autoPublier: c.autoPublier,
    hashtags: c.hashtags,
    secret: Boolean(env('FACEBOOK_SYNC_SECRET')),
    cron: Boolean(env('CRON_SECRET')),
  }
}

function messageErreur(e: unknown): string {
  const brut = e instanceof Error ? e.message : String(e)
  if (/source_id|synchronisations|schema cache|column .*source|relation .*synchronisations/i.test(brut)) {
    return 'La base n’est pas à jour : appliquez la migration supabase/migrations/20261216000006_facebook_sync.sql dans Supabase.'
  }
  return brut.slice(0, 300) || 'Erreur inconnue.'
}

async function apify<T>(chemin: string, init: RequestInit = {}, timeoutMs = 30_000): Promise<T> {
  const token = env('APIFY_TOKEN')
  if (!token) throw new ErreurConfiguration('APIFY_TOKEN manquant dans les variables d’environnement.')
  let res: Response
  try {
    res = await fetch(APIFY_BASE + chemin, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    })
  } catch (e) {
    const delai = e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError')
    throw new Error(delai ? 'Apify ne répond pas (délai dépassé).' : 'Apify est injoignable.')
  }
  const texte = await res.text()
  let json: unknown = null
  try { json = texte ? JSON.parse(texte) : null } catch { /* réponse non JSON */ }
  if (!res.ok) {
    const corps = json as { error?: { message?: string }; message?: string } | null
    const detail = corps?.error?.message ?? corps?.message
    throw new Error(`Apify a refusé la demande (${res.status})${detail ? ` : ${String(detail).slice(0, 200)}` : '.'}`)
  }
  return json as T
}

async function recupererRun(runId: string): Promise<RunApify> {
  if (!ID_VALIDE.test(runId)) throw new Error('Identifiant de run Apify invalide.')
  const r = await apify<{ data: RunApify }>(`/actor-runs/${encodeURIComponent(runId)}`)
  if (!r.data?.id) throw new Error('Réponse Apify inattendue.')
  return r.data
}

async function lancerRun(waitSecs = 35): Promise<RunApify> {
  const c = lireConfig()
  if (!c.token) throw new ErreurConfiguration('APIFY_TOKEN manquant dans les variables d’environnement.')
  const wait = Math.min(Math.max(Math.trunc(waitSecs), 0), 60)
  const fin = `?waitForFinish=${wait}`
  if (c.taskId) {
    if (!ID_VALIDE.test(c.taskId)) throw new ErreurConfiguration('APIFY_FACEBOOK_TASK_ID invalide.')
    const r = await apify<{ data: RunApify }>(
      `/actor-tasks/${encodeURIComponent(c.taskId)}/runs${fin}`,
      { method: 'POST' },
      (wait + 15) * 1000,
    )
    if (!r.data?.id) throw new Error('Réponse Apify inattendue au lancement de la tâche.')
    return r.data
  }
  if (!ACTEUR_VALIDE.test(c.actorId)) throw new ErreurConfiguration('APIFY_FACEBOOK_ACTOR_ID invalide.')
  const input = {
    startUrls: [{ url: c.pageUrl }],
    resultsLimit: c.limiteRun,
    onlyPostsNewerThan: c.onlyPostsNewerThan,
    captionText: false,
  }
  const r = await apify<{ data: RunApify }>(
    `/acts/${encodeURIComponent(c.actorId)}/runs${fin}`,
    { method: 'POST', body: JSON.stringify(input) },
    (wait + 15) * 1000,
  )
  if (!r.data?.id) throw new Error('Réponse Apify inattendue au lancement de l’acteur.')
  return r.data
}

async function dernierRunReussi(): Promise<RunApify | null> {
  const c = lireConfig()
  let chemin: string
  if (c.taskId) {
    if (!ID_VALIDE.test(c.taskId)) throw new ErreurConfiguration('APIFY_FACEBOOK_TASK_ID invalide.')
    chemin = `/actor-tasks/${encodeURIComponent(c.taskId)}/runs?status=SUCCEEDED&desc=true&limit=1`
  } else {
    if (!ACTEUR_VALIDE.test(c.actorId)) throw new ErreurConfiguration('APIFY_FACEBOOK_ACTOR_ID invalide.')
    chemin = `/acts/${encodeURIComponent(c.actorId)}/runs?status=SUCCEEDED&desc=true&limit=1`
  }
  const r = await apify<{ data?: { items?: RunApify[] } }>(chemin)
  return r.data?.items?.[0] ?? null
}

/** Récupère les publications les plus récentes d'un dataset (ordre chronologique inverse côté Apify). */
async function lireDataset(datasetId: string, limite: number): Promise<PostFacebook[]> {
  if (!ID_VALIDE.test(datasetId)) throw new Error('Identifiant de dataset Apify invalide.')
  const n = Math.min(Math.max(Math.trunc(limite), 1), 100)
  const params = new URLSearchParams({ clean: 'true', format: 'json', desc: 'true', limit: String(n) })
  const r = await apify<unknown>(`/datasets/${encodeURIComponent(datasetId)}/items?${params}`, {}, 45_000)
  const items = Array.isArray(r) ? (r as PostFacebook[]) : []
  return items
    .filter(Boolean)
    .sort((a, b) => {
      const ta = Date.parse(String(a.time ?? '')), tb = Date.parse(String(b.time ?? ''))
      return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta)
    })
    .slice(0, n)
}

function hoteImageAutorise(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && /(^|\.)(fbcdn\.net|fbsbx\.com)$/i.test(u.hostname)
  } catch {
    return false
  }
}

/**
 * Les adresses d'images Facebook sont signées et expirent en quelques heures :
 * on copie l'image dans Supabase Storage (grande + miniature) au moment de l'import.
 */
async function copierImage(db: Db, url: string | null): Promise<string | null> {
  if (!url || !hoteImageAutorise(url)) return null
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'image/webp,image/png,image/jpeg,*/*;q=0.8' },
      signal: AbortSignal.timeout(20_000),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(type)) return null
    const octets = Buffer.from(await res.arrayBuffer())
    if (!octets.length || octets.length > 9 * 1024 * 1024) return null
    const contentType = type === 'image/jpg' ? 'image/jpeg' : type
    const chemin = `site/${randomUUID()}.jpg`
    const stock = db.storage.from(BUCKET)
    const [grande, mini] = await Promise.all([
      stock.upload(chemin, octets, { contentType, cacheControl: '31536000', upsert: false }),
      stock.upload(cheminMiniature(chemin), octets, { contentType, cacheControl: '31536000', upsert: false }),
    ])
    if (grande.error || mini.error) {
      console.error('[facebook] image :', (grande.error ?? mini.error)?.message)
      await supprimerImage(db, chemin)
      return null
    }
    return chemin
  } catch (e) {
    console.error('[facebook] image :', e instanceof Error ? e.message : e)
    return null
  }
}

async function supprimerImage(db: Db, chemin: string) {
  try {
    await db.storage.from(BUCKET).remove([chemin, cheminMiniature(chemin)])
  } catch (e) {
    console.error('[facebook] nettoyage image :', e instanceof Error ? e.message : e)
  }
}

async function slugUnique(db: Db, base: string): Promise<string> {
  const propre = base.slice(0, 70).replace(/-+$/g, '') || 'actualite'
  for (let i = 1; i <= 60; i++) {
    const s = i === 1 ? propre : `${propre}-${i}`
    const { data, error } = await db.from('articles').select('id').eq('slug', s).maybeSingle()
    if (error) throw new Error(error.message)
    if (!data) return s
  }
  return `${propre}-${randomUUID().slice(0, 6)}`
}

async function mapLimite<T, R>(items: T[], limite: number, f: (item: T) => Promise<R>): Promise<R[]> {
  const res = new Array<R>(items.length)
  let suivant = 0
  async function travail() {
    for (;;) {
      const i = suivant++
      if (i >= items.length) return
      res[i] = await f(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limite, items.length) }, travail))
  return res
}

async function insererArticle(
  db: Db, analyse: PostAnalyse, image: string | null,
  cfg: ReturnType<typeof lireConfig>,
): Promise<'insere' | 'deja' | 'echec'> {
  for (let essai = 0; essai < 3; essai++) {
    const slug = await slugUnique(db, analyse.slugBase)
    const { error } = await db.from('articles').insert({
      slug,
      titre: analyse.titre,
      resume: analyse.resume,
      contenu: analyse.contenu,
      categorie: cfg.categorie,
      auteur: cfg.auteur,
      image_chemin: image,
      date_publication: analyse.datePublication,
      publie: cfg.autoPublier,
      a_la_une: false,
      source: SOURCE,
      source_id: analyse.postId,
      source_url: analyse.sourceUrl,
    })
    if (!error) return 'insere'
    if (error.code === '23505') {
      // Publication déjà importée par un autre passage, ou slug pris entre-temps.
      const { data } = await db.from('articles').select('id').eq('source', SOURCE).eq('source_id', analyse.postId).maybeSingle()
      if (data) return 'deja'
      continue
    }
    console.error('[facebook] article', analyse.postId, error.message)
    return 'echec'
  }
  return 'echec'
}

async function enregistrerEtat(
  db: Db,
  etat: { statut: 'ok' | 'erreur' | 'en_cours'; message: string; articles?: number; evenements?: number; dataset_id?: string | null },
) {
  try {
    const maintenant = new Date().toISOString()
    const { error } = await db.from('synchronisations').upsert({
      source: SOURCE,
      derniere_execution: maintenant,
      statut: etat.statut,
      message: etat.message.slice(0, 500),
      nb_articles: etat.articles ?? 0,
      nb_evenements: etat.evenements ?? 0,
      dataset_id: etat.dataset_id ?? null,
      mis_a_jour: maintenant,
    }, { onConflict: 'source' })
    if (error) console.error('[facebook] état :', error.message)
  } catch (e) {
    console.error('[facebook] état :', e instanceof Error ? e.message : e)
  }
}

async function ingererDataset(
  db: Db, datasetId: string, options: { limite?: number } = {},
): Promise<ResultatSynchronisation> {
  const cfg = lireConfig()
  const limite = options.limite ?? 30
  const items = await lireDataset(datasetId, limite)
  const analyses: PostAnalyse[] = []
  const vus = new Set<string>()
  for (const item of items) {
    const a = analyserPost(item)
    if (!a || vus.has(a.postId)) continue
    vus.add(a.postId)
    analyses.push(a)
  }
  if (!analyses.length) {
    const premier = items[0] as { error?: unknown; errorDescription?: unknown } | undefined
    const erreurApify = typeof premier?.error === 'string' && premier.error
      ? `Aucune publication récupérée (${typeof premier.errorDescription === 'string' && premier.errorDescription ? premier.errorDescription : premier.error}).`
      : ''
    const message = erreurApify || (items.length
      ? 'Publications sans texte ni image lisibles.'
      : 'Aucune nouvelle publication dans ce run.')
    await enregistrerEtat(db, { statut: 'ok', message, dataset_id: datasetId })
    return { ok: true, statut: 'vide', message, articles: 0, evenements: 0, dataset_id: datasetId }
  }

  const ids = analyses.map(a => a.postId)
  const [artExistants, evtExistants] = await Promise.all([
    db.from('articles').select('source_id').eq('source', SOURCE).in('source_id', ids),
    db.from('evenements').select('source_id').eq('source', SOURCE).in('source_id', ids),
  ])
  if (artExistants.error) throw new Error(artExistants.error.message)
  if (evtExistants.error) throw new Error(evtExistants.error.message)
  const dejaArticles = new Set((artExistants.data ?? []).map(l => String(l.source_id)))
  const dejaEvenements = new Set((evtExistants.data ?? []).map(l => String(l.source_id)))
  const nouveaux = analyses.filter(a => !dejaArticles.has(a.postId))

  let nbArticles = 0, nbEvenements = 0, echecs = 0

  const resultats = await mapLimite(nouveaux, 4, async (a): Promise<'insere' | 'deja' | 'echec'> => {
    let image: string | null = null
    try {
      image = await copierImage(db, a.imageUrl)
      const r = await insererArticle(db, a, image, cfg)
      if (r !== 'insere' && image) await supprimerImage(db, image)
      return r
    } catch (e) {
      console.error('[facebook] article', a.postId, e instanceof Error ? e.message : e)
      if (image) await supprimerImage(db, image)
      return 'echec'
    }
  })
  for (const r of resultats) {
    if (r === 'insere') nbArticles++
    else if (r === 'echec') echecs++
  }

  // Agenda : un post avec un hashtag d'agenda + date et heure lisibles crée un rendez-vous.
  const maintenant = new Date()
  const evenements: (EvenementExtrait & { postId: string; sourceUrl: string | null })[] = []
  for (const a of analyses) {
    if (dejaEvenements.has(a.postId)) continue
    const ev = extraireEvenement(a, cfg.hashtags, maintenant)
    if (ev) evenements.push({ ...ev, postId: a.postId, sourceUrl: a.sourceUrl })
  }
  for (const ev of evenements) {
    const { error } = await db.from('evenements').insert({
      titre: ev.titre,
      debut: ev.debut,
      fin: null,
      lieu: null,
      description: ev.description,
      publie: cfg.autoPublier,
      source: SOURCE,
      source_id: ev.postId,
      source_url: ev.sourceUrl,
    })
    if (error) {
      if (error.code !== '23505') {
        console.error('[facebook] événement', ev.postId, error.message)
        echecs++
      }
    } else nbEvenements++
  }

  let message: string
  if (nbArticles === 0 && nbEvenements === 0 && echecs === 0) message = 'Aucune nouvelle publication à importer.'
  else {
    const total = nbArticles + nbEvenements
    message = `${nbArticles} article${nbArticles > 1 ? 's' : ''} et ${nbEvenements} événement${nbEvenements > 1 ? 's' : ''} ${total > 1 ? 'importés' : 'importé'}.`
    if (echecs) message += ` ${echecs} échec${echecs > 1 ? 's' : ''}.`
  }

  // Un échec partiel laisse le statut en erreur : le passage suivant (webhook, cron
  // ou bouton d'import) réessaiera le même dataset, les posts déjà importés étant ignorés.
  const ok = echecs === 0
  await enregistrerEtat(db, {
    statut: ok ? 'ok' : 'erreur', message, articles: nbArticles, evenements: nbEvenements, dataset_id: datasetId,
  })
  if (nbArticles + nbEvenements > 0) revalidatePath('/', 'layout')
  return { ok, statut: ok ? 'ok' : 'erreur', message, articles: nbArticles, evenements: nbEvenements, dataset_id: datasetId }
}

async function avecEtat(
  f: (db: Db) => Promise<ResultatSynchronisation>,
): Promise<ResultatSynchronisation> {
  let db: Db
  try {
    db = supabaseAdmin()
  } catch (e) {
    return { ok: false, statut: 'erreur', message: messageErreur(e), articles: 0, evenements: 0 }
  }
  try {
    return await f(db)
  } catch (e) {
    const message = messageErreur(e)
    console.error('[facebook] sync :', e instanceof Error ? e.message : e)
    if (!(e instanceof ErreurConfiguration)) await enregistrerEtat(db, { statut: 'erreur', message })
    return { ok: false, statut: 'erreur', message, articles: 0, evenements: 0 }
  }
}

/** Importe les publications d'un dataset Apify précis. */
export function synchroniserDataset(datasetId: string, options: { limite?: number } = {}): Promise<ResultatSynchronisation> {
  return avecEtat(db => ingererDataset(db, datasetId, options))
}

/** Lance un run Apify (tâche si configurée) et importe son résultat s'il se termine à temps. */
export function synchroniserRun(options: { attendre?: number; limite?: number } = {}): Promise<ResultatSynchronisation> {
  return avecEtat(async (db) => {
    const run = await lancerRun(options.attendre ?? 35)
    if (run.status === 'SUCCEEDED' && run.defaultDatasetId) {
      const res = await ingererDataset(db, run.defaultDatasetId, { limite: options.limite })
      return { ...res, run_id: run.id }
    }
    if (run.status === 'READY' || run.status === 'RUNNING') {
      const message = `Run Apify ${run.id} encore en cours : le site sera mis à jour dès sa fin (webhook ou passage suivant).`
      await enregistrerEtat(db, { statut: 'en_cours', message, dataset_id: run.defaultDatasetId ?? null })
      return { ok: true, statut: 'en_cours', message, articles: 0, evenements: 0, run_id: run.id, dataset_id: run.defaultDatasetId ?? null }
    }
    const message = `Le run Apify ${run.id} s’est terminé avec le statut ${run.status}.`
    await enregistrerEtat(db, { statut: 'erreur', message, dataset_id: run.defaultDatasetId ?? null })
    return { ok: false, statut: 'erreur', message, articles: 0, evenements: 0, run_id: run.id, dataset_id: run.defaultDatasetId ?? null }
  })
}

/** Importe le dernier run réussi de la tâche (ou de l'acteur) s'il n'a pas déjà été traité. */
export function synchroniserDernierRun(options: { limite?: number } = {}): Promise<ResultatSynchronisation> {
  return avecEtat(async (db) => {
    const run = await dernierRunReussi()
    if (!run?.defaultDatasetId) {
      return { ok: true, statut: 'vide', message: 'Aucun run Apify réussi pour le moment.', articles: 0, evenements: 0 }
    }
    const { data: etat } = await db.from('synchronisations').select('statut, dataset_id').eq('source', SOURCE).maybeSingle()
    if (etat?.statut === 'ok' && etat.dataset_id === run.defaultDatasetId) {
      return {
        ok: true, statut: 'deja', message: 'Le dernier run réussi est déjà importé.',
        articles: 0, evenements: 0, run_id: run.id, dataset_id: run.defaultDatasetId,
      }
    }
    return ingererDataset(db, run.defaultDatasetId, { limite: options.limite })
  })
}

/** Vérifie un run précis (utilisé par le webhook quand seul l'identifiant est fourni). */
export function synchroniserRunId(runId: string, options: { limite?: number } = {}): Promise<ResultatSynchronisation> {
  return avecEtat(async (db) => {
    const run = await recupererRun(runId)
    if (run.status === 'SUCCEEDED' && run.defaultDatasetId) {
      const res = await ingererDataset(db, run.defaultDatasetId, { limite: options.limite })
      return { ...res, run_id: run.id }
    }
    if (run.status === 'READY' || run.status === 'RUNNING') {
      const message = `Run Apify ${run.id} encore en cours.`
      await enregistrerEtat(db, { statut: 'en_cours', message, dataset_id: run.defaultDatasetId ?? null })
      return { ok: true, statut: 'en_cours', message, articles: 0, evenements: 0, run_id: run.id, dataset_id: run.defaultDatasetId ?? null }
    }
    const message = `Le run Apify ${run.id} s’est terminé avec le statut ${run.status}.`
    await enregistrerEtat(db, { statut: 'erreur', message, dataset_id: run.defaultDatasetId ?? null })
    return { ok: false, statut: 'erreur', message, articles: 0, evenements: 0, run_id: run.id, dataset_id: run.defaultDatasetId ?? null }
  })
}
