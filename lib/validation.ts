import 'server-only'
import type { Champ, Ressource } from './ressources'

/** Fichier envoyé dans le bucket Supabase. */
export const MOTIF_STOCKAGE = /^(site|albums\/[0-9a-f-]{36})\/[0-9a-f-]{36}\.jpg$/
/** Photo livrée avec le site (public/photos). */
export const MOTIF_STATIQUE = /^\/photos\/[a-z0-9-]+\/[0-9]{2}\.jpg$/
export const MOTIF_IMAGE = { test: (c: string) => MOTIF_STOCKAGE.test(c) || MOTIF_STATIQUE.test(c) }
const MOTIF_UUID = /^[0-9a-f-]{36}$/
/** Lien d'une info flash : page du site ou adresse https. */
export const MOTIF_LIEN = /^(\/[A-Za-z0-9/_-]*|https:\/\/[^\s<>"']+)$/

export type Resultat = { ok: true; valeurs: Record<string, unknown> } | { ok: false; erreurs: Record<string, string> }

function lireChamp(c: Champ, fd: FormData): { v?: unknown; e?: string } {
  if (c.type === 'case') return { v: fd.get(c.nom) === 'on' }
  if (c.type === 'jours') {
    const js = fd.getAll(c.nom).map(x => Number(x))
    if (js.some(j => !Number.isInteger(j) || j < 0 || j > 6)) return { e: 'Jours invalides' }
    return { v: [...new Set(js)].sort() }
  }
  const brut = String(fd.get(c.nom) ?? '').replace(/\r\n/g, '\n').trim()
  if (!brut) return c.requis ? { e: 'Champ obligatoire' } : { v: c.type === 'nombre' ? 0 : null }
  if (c.max && brut.length > c.max) return { e: `${c.max} caractères maximum` }
  switch (c.type) {
    case 'nombre': {
      const n = Number(brut)
      return Number.isInteger(n) && Math.abs(n) < 100000 ? { v: n } : { e: 'Nombre entier attendu' }
    }
    case 'date': return /^\d{4}-\d{2}-\d{2}$/.test(brut) && !isNaN(Date.parse(brut)) ? { v: brut } : { e: 'Date invalide' }
    case 'dateheure': {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(brut)) return { e: 'Date et heure invalides' }
      const iso = brut + ':00Z' // Abidjan = UTC+0 toute l'année
      return isNaN(Date.parse(iso)) ? { e: 'Date et heure invalides' } : { v: iso }
    }
    case 'heure': return /^([01]\d|2[0-3]):[0-5]\d$/.test(brut) ? { v: brut } : { e: 'Heure invalide (HH:MM)' }
    case 'lien': return MOTIF_LIEN.test(brut) && !brut.startsWith('//') ? { v: brut } : { e: 'Lien invalide : une page du site (/…) ou une adresse https://' }
    case 'image': return MOTIF_IMAGE.test(brut) ? { v: brut } : { e: 'Image invalide' }
    case 'cache': return c.nom.endsWith('_id') && !MOTIF_UUID.test(brut) ? { e: 'Identifiant invalide' } : { v: brut }
    default: return { v: brut }
  }
}

export function valider(r: Ressource, fd: FormData): Resultat {
  const valeurs: Record<string, unknown> = {}, erreurs: Record<string, string> = {}
  for (const c of r.champs) {
    const { v, e } = lireChamp(c, fd)
    if (e) erreurs[c.nom] = e
    else valeurs[c.nom] = v
  }
  if (r.table === 'horaires' && !valeurs.heure && !valeurs.libelle) erreurs.heure = 'Indiquez une heure ou un libellé'
  if (r.table === 'evenements' && valeurs.fin && valeurs.debut && String(valeurs.fin) < String(valeurs.debut)) erreurs.fin = 'La fin est avant le début'
  return Object.keys(erreurs).length ? { ok: false, erreurs } : { ok: true, valeurs }
}
