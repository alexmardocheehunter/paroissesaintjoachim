import 'server-only'
import { urlImage, urlMiniature } from './supabase'
import type { HoraireGroupe, Photo } from './types'
import type { MessesParJour } from '@/components/site/ProchaineMesse'
import type { PhotoVue } from '@/components/site/Galerie'

export function messesParJour(groupes: HoraireGroupe[]): MessesParJour {
  const r: MessesParJour = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }
  for (const g of groupes) for (const j of g.jours) for (const h of g.horaires) {
    if (h.est_messe && h.heure) r[j].push([+h.heure.slice(0, 2), +h.heure.slice(3, 5), h.description])
  }
  for (const j of Object.keys(r)) r[+j].sort((a, b) => a[0] * 60 + a[1] - (b[0] * 60 + b[1]))
  return r
}

export function photosVue(photos: Photo[]): PhotoVue[] {
  return photos.map((p, i) => ({
    id: p.id, grande: urlImage(p.chemin)!, mini: urlMiniature(p.chemin)!, legende: p.legende, clair: i % 2 === 1,
  }))
}
