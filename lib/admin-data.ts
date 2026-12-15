import 'server-only'
import { supabaseAdmin } from './supabase'
import type { Ressource } from './ressources'

export function urlBaseImages(): string {
  return `${process.env.SUPABASE_URL?.trim()}/storage/v1/object/public/photos`
}

export async function lister(r: Ressource, limite = 300): Promise<Record<string, unknown>[]> {
  let q = supabaseAdmin().from(r.table).select('*')
  for (const o of r.ordre) q = q.order(o.col, { ascending: o.asc })
  const { data, error } = await q.limit(limite)
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function lire(r: Ressource, id: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabaseAdmin().from(r.table).select('*').eq(r.pk, id).maybeSingle()
  if (error) throw new Error(error.message)
  return data
}
