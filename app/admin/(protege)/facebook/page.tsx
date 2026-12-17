import Link from 'next/link'
import { SynchroFacebook } from '@/components/admin/SynchroFacebook'
import { etatConfigurationFacebook } from '@/lib/facebook-sync'
import { dateLongue, heure } from '@/lib/format'
import { supabaseAdmin } from '@/lib/supabase'
import type { Synchronisation } from '@/lib/types'

export const maxDuration = 60

type ArticleImporte = { id: string; titre: string; slug: string; date_publication: string; publie: boolean; source_url: string | null }
type EvenementImporte = { id: string; titre: string; debut: string; publie: boolean }

const STATUTS: Record<string, string> = {
  ok: 'réussie', erreur: 'en échec', en_cours: 'en cours', jamais: 'jamais synchronisée',
}

function Pastille({ ok, oui = 'oui', non = 'non' }: { ok: boolean; oui?: string; non?: string }) {
  return <span className={`pastille ${ok ? 'oui' : 'non'}`}>{ok ? oui : non}</span>
}

export default async function Facebook() {
  const cfg = etatConfigurationFacebook()
  let etat: Synchronisation | null = null
  let articles: ArticleImporte[] = []
  let evenements: EvenementImporte[] = []
  let schemaPret = true

  try {
    const db = supabaseAdmin()
    const r = await db.from('synchronisations').select('*').eq('source', 'facebook').maybeSingle()
    if (r.error) throw r.error
    etat = (r.data as Synchronisation | null) ?? null
    const [ra, re] = await Promise.all([
      db.from('articles').select('id, titre, slug, date_publication, publie, source_url')
        .eq('source', 'facebook').order('cree_le', { ascending: false }).limit(10),
      db.from('evenements').select('id, titre, debut, publie')
        .eq('source', 'facebook').order('cree_le', { ascending: false }).limit(6),
    ])
    if (!ra.error && ra.data) articles = ra.data as ArticleImporte[]
    if (!re.error && re.data) evenements = re.data as EvenementImporte[]
  } catch (e) {
    schemaPret = false
    console.error('[admin/facebook]', e instanceof Error ? e.message : e)
  }

  const pageAffichee = cfg.page.replace(/^https:\/\/(www\.|m\.|web\.)?facebook\.com\//i, '').replace(/\/$/, '')

  return (
    <>
      <div className="a-tete">
        <div>
          <h1>Facebook</h1>
          <p>Importe les publications de la page Facebook dans les actualités et l’agenda du site.</p>
        </div>
        <a className="a-btn ligne" href="https://console.apify.com/actors/tasks" target="_blank" rel="noopener noreferrer">Ouvrir Apify ↗</a>
      </div>

      {!schemaPret && (
        <section className="a-panneau">
          <p className="a-message erreur">
            La base de données n’est pas encore prête. Appliquez la migration <code>supabase/migrations/20261216000006_facebook_sync.sql</code> dans Supabase, puis rechargez cette page.
          </p>
        </section>
      )}

      <section className="a-panneau">
        <h2>Synchronisation</h2>
        <p style={{ margin: '0 0 8px' }}>
          {etat
            ? <>Dernière activité : <strong>{dateLongue(etat.derniere_execution ?? etat.mis_a_jour)} à {heure(etat.derniere_execution ?? etat.mis_a_jour)}</strong>{' · '}{STATUTS[etat.statut] ?? etat.statut}</>
            : 'Aucune synchronisation enregistrée pour le moment.'}
        </p>
        {etat?.message && <p className="aide" style={{ margin: '0 0 14px' }}>{etat.message}</p>}
        <SynchroFacebook actif={cfg.apify} />
      </section>

      <section className="a-panneau">
        <h2>Réglages</h2>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
          <li>Jeton Apify (<code>APIFY_TOKEN</code>) : <Pastille ok={cfg.apify} oui="configuré" non="manquant" /></li>
          <li>Lancement : {cfg.tache ? 'tâche Apify planifiée' : 'acteur Apify lancé directement (aucune tâche configurée)'}</li>
          <li>Page surveillée : <a href={cfg.page} target="_blank" rel="noopener noreferrer">{pageAffichee} ↗</a></li>
          <li>Publication automatique : <Pastille ok={cfg.autoPublier} oui="oui" non="non (brouillons à relire)" /></li>
          <li>Hashtags d’agenda : {cfg.hashtags.join(', ')}</li>
          <li>Secret du webhook (<code>FACEBOOK_SYNC_SECRET</code>) : <Pastille ok={cfg.secret} oui="configuré" non="manquant" /></li>
          <li>Rattrapage quotidien Vercel (<code>CRON_SECRET</code>) : <Pastille ok={cfg.cron} oui="configuré" non="facultatif" /></li>
        </ul>
      </section>

      <section style={{ marginBottom: 24 }}>
        <h2>Dernières actualités importées</h2>
        {articles.length ? (
          <table className="a-table">
            <thead><tr><th>Titre</th><th className="opt">Date</th><th className="opt">Statut</th></tr></thead>
            <tbody>
              {articles.map(a => (
                <tr key={a.id}>
                  <td>
                    <Link href={`/admin/actualites/${a.id}`}>{a.titre}</Link>
                    {a.source_url && <> · <a href={a.source_url} target="_blank" rel="noopener noreferrer">Facebook ↗</a></>}
                  </td>
                  <td className="opt">{dateLongue(a.date_publication)}</td>
                  <td className="opt"><span className={`pastille ${a.publie ? 'oui' : 'non'}`}>{a.publie ? 'Publié' : 'Brouillon'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="aide">Aucune actualité importée pour le moment.</p>}
      </section>

      <section>
        <h2>Derniers rendez-vous importés</h2>
        {evenements.length ? (
          <table className="a-table">
            <thead><tr><th>Titre</th><th className="opt">Début</th><th className="opt">Statut</th></tr></thead>
            <tbody>
              {evenements.map(e => (
                <tr key={e.id}>
                  <td>{e.titre}</td>
                  <td className="opt">{dateLongue(e.debut)} à {heure(e.debut)}</td>
                  <td className="opt"><span className={`pastille ${e.publie ? 'oui' : 'non'}`}>{e.publie ? 'Publié' : 'Brouillon'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="aide">Aucun rendez-vous importé pour le moment. Un post crée un rendez-vous s’il contient le hashtag d’agenda et une date avec une heure (ex. « #agenda 24/12/2026 à 18h30 »).</p>}
      </section>
    </>
  )
}
