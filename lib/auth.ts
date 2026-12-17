import 'server-only'
import { createHash, pbkdf2Sync, scryptSync, timingSafeEqual } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE_SESSION, DUREE_SESSION_S, creerJeton, jetonValide } from './session'
import { supabaseAdmin } from './supabase'

const MAX_ECHECS_IP = 5           // essais ratés par adresse avant blocage
const BLOCAGE_IP_MIN = 15
const MAX_ECHECS_GLOBAL = 30      // essais ratés tous visiteurs confondus, par heure
const BLOCAGE_GLOBAL_MIN = 30

/**
 * Vérifie un PIN contre l'empreinte ADMIN_PIN_HASH. Deux formats acceptés :
 *   scrypt:N:r:p:sel:empreinte          (npm run pin:hash)
 *   pbkdf2:sha256:iterations:sel:empreinte (page /admin/connexion, calculée dans le navigateur)
 */
/**
 * Lit ADMIN_PIN_HASH en tolérant les erreurs de collage courantes :
 * guillemets autour, « ADMIN_PIN_HASH= » devant, espaces ou retours à la ligne.
 */
function lireEmpreinte(): string {
  let v = (process.env.ADMIN_PIN_HASH ?? '').trim()
  v = v.replace(/^ADMIN_PIN_HASH\s*=\s*/i, '').trim()
  v = v.replace(/^["'`]+|["'`]+$/g, '')
  return v.replace(/\s+/g, '')
}

const MOTIF_SCRYPT = /^scrypt:\d+:\d+:\d+:[A-Za-z0-9_-]{16,}:[A-Za-z0-9_-]{22,}$/
const MOTIF_PBKDF2 = /^pbkdf2:sha256:\d+:[A-Za-z0-9_-]{16,}:[A-Za-z0-9_-]{22,}$/

/** absente : variable vide ; invalide : valeur qui n'est pas une empreinte produite par le site. */
export function etatEmpreinte(): 'absente' | 'invalide' | 'ok' {
  const v = lireEmpreinte()
  if (!v) return 'absente'
  return MOTIF_SCRYPT.test(v) || MOTIF_PBKDF2.test(v) ? 'ok' : 'invalide'
}

export function pinCorrect(pin: string): boolean {
  const ref = lireEmpreinte()
  if (!ref) return false
  const parts = ref.split(':')
  try {
    let calc: Buffer, att: Buffer
    if (parts[0] === 'scrypt' && parts.length === 6) {
      const [, N, r, p, sel, attendu] = parts
      att = Buffer.from(attendu, 'base64url')
      calc = scryptSync(pin, Buffer.from(sel, 'base64url'), att.length, { N: +N, r: +r, p: +p, maxmem: 64 * 1024 * 1024 })
    } else if (parts[0] === 'pbkdf2' && parts[1] === 'sha256' && parts.length === 5) {
      const [, , iter, sel, attendu] = parts
      if (!(+iter >= 100000 && +iter <= 5000000)) return false
      att = Buffer.from(attendu, 'base64url')
      calc = pbkdf2Sync(pin, Buffer.from(sel, 'base64url'), +iter, att.length, 'sha256')
    } else return false
    return att.length >= 16 && calc.length === att.length && timingSafeEqual(calc, att)
  } catch {
    return false
  }
}

async function cleVisiteur(): Promise<string> {
  const h = await headers()
  const ip = (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'inconnu').trim()
  return 'ip:' + createHash('sha256').update(ip + (process.env.ADMIN_SESSION_SECRET ?? '')).digest('hex').slice(0, 32)
}

type Tentative = { cle: string; echecs: number; premier_echec: string; bloque_jusqua: string | null }

async function lireTentative(cle: string): Promise<Tentative | null> {
  const { data } = await supabaseAdmin().from('admin_tentatives').select('*').eq('cle', cle).maybeSingle()
  return data as Tentative | null
}

/** Renvoie le nombre de minutes de blocage restantes, ou 0. */
export async function blocageRestant(): Promise<number> {
  const maintenant = Date.now()
  for (const cle of [await cleVisiteur(), 'global']) {
    const t = await lireTentative(cle)
    if (t?.bloque_jusqua && new Date(t.bloque_jusqua).getTime() > maintenant)
      return Math.ceil((new Date(t.bloque_jusqua).getTime() - maintenant) / 60000)
  }
  return 0
}

async function noterEchecPour(cle: string, max: number, fenetreMin: number, blocageMin: number) {
  const t = await lireTentative(cle)
  const maintenant = Date.now()
  const fenetreExpiree = !t || maintenant - new Date(t.premier_echec).getTime() > fenetreMin * 60000
  const echecs = fenetreExpiree ? 1 : t!.echecs + 1
  await supabaseAdmin().from('admin_tentatives').upsert({
    cle,
    echecs,
    premier_echec: fenetreExpiree ? new Date(maintenant).toISOString() : t!.premier_echec,
    bloque_jusqua: echecs >= max ? new Date(maintenant + blocageMin * 60000).toISOString() : null,
  })
}

export async function noterEchec() {
  await noterEchecPour(await cleVisiteur(), MAX_ECHECS_IP, BLOCAGE_IP_MIN, BLOCAGE_IP_MIN)
  await noterEchecPour('global', MAX_ECHECS_GLOBAL, 60, BLOCAGE_GLOBAL_MIN)
}

export async function effacerEchecs() {
  await supabaseAdmin().from('admin_tentatives').delete().eq('cle', await cleVisiteur())
}

export async function ouvrirSession() {
  const c = await cookies()
  c.set(COOKIE_SESSION, await creerJeton(), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: DUREE_SESSION_S,
  })
}

export async function fermerSession() {
  const c = await cookies()
  c.delete(COOKIE_SESSION)
}

export async function estConnecte(): Promise<boolean> {
  const c = await cookies()
  return jetonValide(c.get(COOKIE_SESSION)?.value)
}

/** À appeler au début de chaque action et page admin. */
export async function exigerAdmin() {
  if (!(await estConnecte())) redirect('/admin/connexion')
}

export function adminConfigure(): { ok: boolean; manque: string[] } {
  const manque = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'ADMIN_PIN_HASH', 'ADMIN_SESSION_SECRET']
    .filter(n => !process.env[n]?.trim())
  if (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim().length < 32) manque.push('ADMIN_SESSION_SECRET (32 caractères minimum)')
  return { ok: manque.length === 0, manque }
}
