'use server'
import { exigerAdmin } from '@/lib/auth'
import {
  synchroniserDernierRun, synchroniserRun, type ResultatSynchronisation,
} from '@/lib/facebook-sync'

/** Déclenché depuis /admin/facebook : lance un run Apify ou importe le dernier run réussi. */
export async function actionFacebook(mode: 'run' | 'latest'): Promise<ResultatSynchronisation> {
  await exigerAdmin()
  if (mode === 'run') return synchroniserRun({ attendre: 35 })
  if (mode === 'latest') return synchroniserDernierRun({ limite: 25 })
  return { ok: false, statut: 'erreur', message: 'Action inconnue.', articles: 0, evenements: 0 }
}
