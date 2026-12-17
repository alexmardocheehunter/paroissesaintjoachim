// Configure la synchronisation Facebook de la paroisse sur Apify :
//   - une tâche « paroisse-facebook-sync » (acteur apify/facebook-posts-scraper, petits volumes) ;
//   - une planification une fois par jour (18 h, heure d'Abidjan) pour limiter le coût Apify ;
//   - un webhook vers /api/facebook/sync si l'adresse publique du site est fournie.
//
// Usage :
//   npm run apify:setup
//   npm run apify:setup -- --site https://paroisse-saint-joachim.vercel.app
// Options : --site URL, --cron "0 18 * * *", --limit 10
// Le script est idempotent : relancez-le sans crainte, il met à jour l'existant.
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..')
const NOM_TACHE = 'paroisse-facebook-sync'
const PAGE_DEFAUT = 'https://www.facebook.com/DieuBatit'
const CRON_DEFAUT = '0 18 * * *'
const FUSEAU = 'Africa/Abidjan'

function lireEnvFichier(fichier) {
  if (!existsSync(fichier)) return {}
  const out = {}
  for (const ligne of readFileSync(fichier, 'utf8').split(/\r?\n/)) {
    const m = ligne.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m) continue
    let v = m[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    out[m[1]] = v
  }
  return out
}

const envFichier = {
  ...lireEnvFichier(join(RACINE, '.env')),
  ...lireEnvFichier(join(RACINE, '.env.local')),
}
const env = nom => (process.env[nom]?.trim() || envFichier[nom]?.trim() || '')

/** Ajoute ou remplace une clé dans .env (sans toucher au reste du fichier). */
function majEnv(cle, valeur) {
  const fichier = join(RACINE, '.env')
  let texte = existsSync(fichier) ? readFileSync(fichier, 'utf8') : ''
  const re = new RegExp(`^${cle}=.*$`, 'm')
  if (re.test(texte)) texte = texte.replace(re, `${cle}=${valeur}`)
  else texte = texte + (texte && !texte.endsWith('\n') ? '\n' : '') + `${cle}=${valeur}\n`
  writeFileSync(fichier, texte, 'utf8')
  envFichier[cle] = valeur
}

function option(nom) {
  const i = process.argv.indexOf(nom)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const token = env('APIFY_TOKEN')
if (!token) {
  console.error('APIFY_TOKEN manquant : renseignez-le dans .env (ou l’environnement) avant de lancer ce script.')
  process.exit(1)
}

async function apify(chemin, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`https://api.apify.com/v2${chemin}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    throw new Error(`Apify injoignable (${method} ${chemin.split('?')[0]}).`)
  }
  const texte = await res.text()
  let json = null
  try { json = texte ? JSON.parse(texte) : null } catch { /* réponse non JSON */ }
  if (!res.ok) {
    const detail = json?.error?.message || json?.message || `HTTP ${res.status}`
    throw new Error(`Apify a refusé ${method} ${chemin.split('?')[0]} : ${detail}`)
  }
  return json
}

async function principal() {
  const limite = Number(option('--limit') ?? 10)
  if (!Number.isInteger(limite) || limite < 1 || limite > 50) throw new Error('--limit doit être un entier entre 1 et 50.')
  const cron = String(option('--cron') || env('APIFY_FACEBOOK_CRON') || CRON_DEFAUT).trim()
  if (cron.split(/\s+/).length !== 5) throw new Error('Expression cron invalide (5 champs attendus, ex. "0 18 * * *").')
  const pageUrl = env('FACEBOOK_PAGE_URL') || PAGE_DEFAUT

  const input = {
    startUrls: [{ url: pageUrl }],
    resultsLimit: limite,
    onlyPostsNewerThan: env('FACEBOOK_ONLY_POSTS_NEWER_THAN') || '3 days',
    captionText: false,
  }
  const options = {
    build: 'latest',
    memoryMbytes: 1024,
    timeoutSecs: 300,
    maxTotalChargeUsd: 0.25,
  }

  // 1. Tâche Apify
  let taskId = env('APIFY_FACEBOOK_TASK_ID')
  if (taskId) {
    try {
      const r = await apify(`/actor-tasks/${encodeURIComponent(taskId)}`)
      if (r?.data?.id !== taskId) taskId = ''
    } catch {
      console.warn(`Tâche ${taskId} introuvable, elle sera recréée.`)
      taskId = ''
    }
  }
  if (!taskId) {
    const liste = await apify('/actor-tasks?limit=100')
    taskId = (liste?.data?.items ?? []).find(t => t.name === NOM_TACHE)?.id ?? ''
  }
  const corpsTache = {
    name: NOM_TACHE,
    title: 'Paroisse Saint Joachim – publications Facebook',
    description: 'Relève les nouvelles publications de la page Facebook de la paroisse (volume limité).',
    input,
    options,
  }
  if (taskId) {
    await apify(`/actor-tasks/${encodeURIComponent(taskId)}`, { method: 'PUT', body: corpsTache })
    console.log(`Tâche Apify mise à jour : ${taskId}`)
  } else {
    const r = await apify('/actor-tasks', {
      method: 'POST',
      body: { actId: 'apify~facebook-posts-scraper', ...corpsTache },
    })
    taskId = r?.data?.id
    if (!taskId) throw new Error('Création de la tâche : identifiant absent de la réponse Apify.')
    console.log(`Tâche Apify créée : ${taskId}`)
  }
  majEnv('APIFY_FACEBOOK_TASK_ID', taskId)

  // 2. Planification
  const listeSchedules = await apify('/schedules?limit=100')
  const scheduleId = (listeSchedules?.data?.items ?? []).find(s => s.name === NOM_TACHE)?.id ?? ''
  const corpsSchedule = {
    name: NOM_TACHE,
    title: 'Paroisse St Joachim – synchro Facebook',
    description: 'Lance la collecte des nouvelles publications Facebook de la paroisse.',
    isEnabled: true,
    cronExpression: cron,
    timezone: FUSEAU,
    actions: [{ type: 'RUN_ACTOR_TASK', actorTaskId: taskId }],
  }
  if (scheduleId) {
    await apify(`/schedules/${encodeURIComponent(scheduleId)}`, { method: 'PUT', body: corpsSchedule })
    console.log(`Planification mise à jour : ${cron} (${FUSEAU})`)
  } else {
    const r = await apify('/schedules', { method: 'POST', body: corpsSchedule })
    if (!r?.data?.id) throw new Error('Création de la planification : identifiant absent de la réponse Apify.')
    console.log(`Planification créée : ${cron} (${FUSEAU})`)
  }

  // 3. Secrets partagés (webhook et cron Vercel)
  let secret = env('FACEBOOK_SYNC_SECRET')
  if (!secret) {
    secret = randomBytes(32).toString('base64url')
    majEnv('FACEBOOK_SYNC_SECRET', secret)
    console.log('FACEBOOK_SYNC_SECRET généré et enregistré dans .env (à recopier dans Vercel).')
  }
  let cronSecret = env('CRON_SECRET')
  if (!cronSecret) {
    cronSecret = randomBytes(32).toString('base64url')
    majEnv('CRON_SECRET', cronSecret)
    console.log('CRON_SECRET généré et enregistré dans .env (à recopier dans Vercel).')
  }

  // 4. Webhook (nécessite l'adresse publique du site)
  const siteBrut = String(option('--site') || env('FACEBOOK_SITE_URL') || env('NEXT_PUBLIC_SITE_URL') || '').trim()
  if (!siteBrut) {
    console.log('')
    console.log('Webhook non créé : adresse publique du site inconnue.')
    console.log('Une fois le site déployé, relancez :')
    console.log('  npm run apify:setup -- --site https://votre-site.vercel.app')
    console.log('(Sans webhook, ajoutez CRON_SECRET dans Vercel : le cron quotidien importe le dernier run.)')
  } else {
    let cible
    try {
      const u = new URL(siteBrut)
      if (!['https:', 'http:'].includes(u.protocol)) throw new Error('protocole')
      if (u.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(u.hostname)) throw new Error('https requis')
      cible = new URL('/api/facebook/sync', u).toString()
    } catch {
      throw new Error(`Adresse de site invalide : ${siteBrut} (ex. https://paroisse-saint-joachim.vercel.app).`)
    }
    if (['localhost', '127.0.0.1'].includes(new URL(cible).hostname)) {
      console.log('Webhook ignoré : Apify ne peut pas appeler localhost. Relancez avec l’adresse publique du site.')
    } else {
      const base = new URL(cible).origin
      if (!env('NEXT_PUBLIC_SITE_URL')) {
        majEnv('NEXT_PUBLIC_SITE_URL', base)
        console.log(`NEXT_PUBLIC_SITE_URL enregistré dans .env : ${base}`)
      }
      const corpsWebhook = {
        eventTypes: ['ACTOR.RUN.SUCCEEDED'],
        condition: { actorTaskId: taskId },
        requestUrl: cible,
        description: 'Paroisse Saint Joachim : mise à jour du site après une collecte Facebook réussie.',
        headersTemplate: JSON.stringify({ Authorization: `Bearer ${secret}` }),
      }
      const listeWebhooks = await apify('/webhooks?limit=100')
      const existant = (listeWebhooks?.data?.items ?? []).find(w =>
        w.requestUrl === cible && w.condition?.actorTaskId === taskId && (w.eventTypes ?? []).includes('ACTOR.RUN.SUCCEEDED'))
      if (existant?.id) {
        await apify(`/webhooks/${encodeURIComponent(existant.id)}`, { method: 'PUT', body: corpsWebhook })
        console.log(`Webhook mis à jour : ${cible}`)
      } else {
        const r = await apify('/webhooks', { method: 'POST', body: corpsWebhook })
        if (!r?.data?.id) throw new Error('Création du webhook : identifiant absent de la réponse Apify.')
        console.log(`Webhook créé : ${cible}`)
      }
    }
  }

  console.log('')
  console.log('À faire dans Vercel (Production et Preview), puis redéployer :')
  console.log('  - APIFY_TOKEN (déjà dans .env, ne pas le diffuser)')
  console.log(`  - APIFY_FACEBOOK_TASK_ID=${taskId}`)
  console.log('  - FACEBOOK_SYNC_SECRET (valeur dans .env, ne pas la diffuser)')
  console.log('  - CRON_SECRET (valeur dans .env, ne pas la diffuser) pour le rattrapage quotidien')
  console.log('  - NEXT_PUBLIC_SITE_URL (adresse publique du site)')
  console.log('  - appliquer supabase/migrations/20261216000006_facebook_sync.sql dans Supabase')
}

principal().catch(e => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
