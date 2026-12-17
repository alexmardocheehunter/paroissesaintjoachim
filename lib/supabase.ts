import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export const BUCKET = 'photos'

function lire(nom: string): string | undefined {
  const v = process.env[nom]
  return v && v.trim() ? v.trim() : undefined
}

export function supabaseConfigure(): boolean {
  return Boolean(lire('SUPABASE_URL') && lire('SUPABASE_PUBLISHABLE_KEY'))
}

const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }

let clientPublic: SupabaseClient | null = null
/** Client en lecture seule (clé publique) : soumis aux règles RLS. */
export function supabasePublic(): SupabaseClient {
  if (clientPublic) return clientPublic
  const url = lire('SUPABASE_URL'), cle = lire('SUPABASE_PUBLISHABLE_KEY')
  if (!url || !cle) throw new Error('SUPABASE_URL ou SUPABASE_PUBLISHABLE_KEY manquant')
  clientPublic = createClient(url, cle, options)
  return clientPublic
}

let clientAdmin: SupabaseClient | null = null
/** Client privilégié (clé secrète) : uniquement dans des actions serveur après vérification de la session admin. */
export function supabaseAdmin(): SupabaseClient {
  if (clientAdmin) return clientAdmin
  const url = lire('SUPABASE_URL'), cle = lire('SUPABASE_SECRET_KEY')
  if (!url || !cle) throw new Error('SUPABASE_URL ou SUPABASE_SECRET_KEY manquant')
  clientAdmin = createClient(url, cle, options)
  return clientAdmin
}

/** URL publique d'une image du bucket. */
export function urlImage(chemin: string | null | undefined): string | null {
  if (chemin && chemin.startsWith('/photos/')) return chemin // photo livrée avec le site (dossier public/)
  const url = lire('SUPABASE_URL')
  if (!chemin || !url) return null
  return `${url}/storage/v1/object/public/${BUCKET}/${chemin.split('/').map(encodeURIComponent).join('/')}`
}

/** Miniature générée à l'envoi : même chemin suffixé -mini. */
export function cheminMiniature(chemin: string): string {
  return chemin.replace(/\.(jpg|jpeg|webp|png)$/i, '-mini.jpg')
}
export function urlMiniature(chemin: string | null | undefined): string | null {
  return chemin ? urlImage(cheminMiniature(chemin)) : null
}
