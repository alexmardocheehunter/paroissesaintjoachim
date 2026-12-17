'use server'
import { exigerAdmin } from '@/lib/auth'
import {
  synchroniserDataset, synchroniserDernierRun, synchroniserRun, type ResultatSynchronisation,
} from '@/lib/facebook-sync'

/**
 * Déclenché depuis /admin/facebook : lance un run Apify, importe le dernier run réussi
 * ou un dataset précis (utile pour un premier import de publications déjà collectées).
 */
export async function actionFacebook(
  mode: 'run' | 'latest' | 'dataset', datasetId?: string,
): Promise<ResultatSynchronisation> {
  await exigerAdmin()
  if (mode === 'run') return synchroniserRun({ attendre: 35 })
  if (mode === 'latest') return synchroniserDernierRun({ limite: 25 })
  if (mode === 'dataset') {
    const id = String(datasetId ?? '').trim()
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) {
      return { ok: false, statut: 'erreur', message: 'Identifiant de dataset Apify invalide.', articles: 0, evenements: 0 }
    }
    return synchroniserDataset(id, { limite: 25 })
  }
  return { ok: false, statut: 'erreur', message: 'Action inconnue.', articles: 0, evenements: 0 }
}
