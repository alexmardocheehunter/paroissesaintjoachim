import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import {
  synchroniserDataset, synchroniserDernierRun, synchroniserRun, synchroniserRunId,
  type ResultatSynchronisation,
} from '@/lib/facebook-sync'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function egal(a: string, b: string): boolean {
  return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())
}

/** Accepte le secret du webhook Apify ou le secret du cron Vercel, dans l'en-tête Authorization. */
function autorise(req: Request): boolean {
  const secrets = [process.env.FACEBOOK_SYNC_SECRET, process.env.CRON_SECRET]
    .map(s => s?.trim()).filter((s): s is string => Boolean(s))
  if (!secrets.length) return false
  const porteurs = [
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ?? '',
    req.headers.get('x-facebook-sync-secret')?.trim() ?? '',
  ].filter(Boolean)
  return porteurs.some(p => secrets.some(s => egal(p, s)))
}

function nonAutorise(req: Request) {
  void req
  const configure = Boolean(process.env.FACEBOOK_SYNC_SECRET?.trim() || process.env.CRON_SECRET?.trim())
  return NextResponse.json(
    { ok: false, message: configure ? 'Accès refusé.' : 'Synchronisation non configurée : FACEBOOK_SYNC_SECRET manquant.' },
    { status: configure ? 401 : 503 },
  )
}

function reponse(r: ResultatSynchronisation) {
  return NextResponse.json({
    ok: r.ok,
    statut: r.statut,
    message: r.message,
    articles: r.articles,
    evenements: r.evenements,
    ...(r.dataset_id ? { dataset_id: r.dataset_id } : {}),
    ...(r.run_id ? { run_id: r.run_id } : {}),
  }, { status: r.ok ? 200 : 500 })
}

type Corps = Record<string, unknown>

function texte(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined
}

function limiteDe(v: unknown): number | undefined {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isInteger(n) && n >= 1 && n <= 100 ? n : undefined
}

/** Rattrapage quotidien (Vercel Cron) : importe le dernier run réussi s'il est nouveau. */
export async function GET(req: Request) {
  if (!autorise(req)) return nonAutorise(req)
  return reponse(await synchroniserDernierRun())
}

/**
 * Webhook Apify (ACTOR.RUN.SUCCEEDED), appel manuel ou lancement d'un run.
 * Corps accepté : { eventType, resource } (Apify) ; { datasetId } ; { runId } ; { action: "run" | "latest" }.
 */
export async function POST(req: Request) {
  if (!autorise(req)) return nonAutorise(req)
  let corps: Corps = {}
  const brut = await req.text()
  if (brut.trim()) {
    try {
      const j: unknown = JSON.parse(brut)
      if (j && typeof j === 'object' && !Array.isArray(j)) corps = j as Corps
      else return NextResponse.json({ ok: false, message: 'Corps JSON invalide.' }, { status: 400 })
    } catch {
      return NextResponse.json({ ok: false, message: 'Corps JSON invalide.' }, { status: 400 })
    }
  }

  const limite = limiteDe(corps.limite)

  // Webhook Apify : { eventType, resource: { ...run }, resourceId }
  const eventType = texte(corps.eventType)
  if (eventType) {
    if (eventType !== 'ACTOR.RUN.SUCCEEDED') return NextResponse.json({ ok: true, ignore: true })
    const ressource = (
      corps.resource && typeof corps.resource === 'object' ? corps.resource
        : corps.eventData && typeof corps.eventData === 'object' ? corps.eventData
          : {}
    ) as Corps
    const datasetId = texte(ressource.defaultDatasetId) ?? texte(corps.defaultDatasetId)
    if (datasetId) return reponse(await synchroniserDataset(datasetId, { limite }))
    const runId = texte(ressource.id) ?? texte(ressource.actorRunId) ?? texte(corps.resourceId)
    if (runId) return reponse(await synchroniserRunId(runId, { limite }))
    return NextResponse.json({ ok: true, ignore: true, message: 'Webhook sans dataset ni run.' })
  }

  const datasetId = texte(corps.datasetId)
  if (datasetId) return reponse(await synchroniserDataset(datasetId, { limite }))
  const runId = texte(corps.runId)
  if (runId) return reponse(await synchroniserRunId(runId, { limite }))
  const action = texte(corps.action)
  if (action === 'run') return reponse(await synchroniserRun({ limite }))
  if (action === 'latest' || !action) return reponse(await synchroniserDernierRun({ limite }))
  return NextResponse.json(
    { ok: false, message: 'Action inconnue (run, latest, datasetId ou runId attendus).' },
    { status: 400 },
  )
}
