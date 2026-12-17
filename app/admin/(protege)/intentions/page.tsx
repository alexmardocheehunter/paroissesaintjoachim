import Link from 'next/link'
import { changerStatutIntention, supprimerIntention } from '@/app/actions/admin'
import { BoutonAction } from '@/components/admin/BoutonAction'
import { dateLongue, heure } from '@/lib/format'
import { supabaseAdmin } from '@/lib/supabase'
import type { IntentionMesse } from '@/lib/types'

const FILTRES = [['nouvelle', 'Nouvelles'], ['traitee', 'Traitées'], ['archivee', 'Archivées']] as const

export default async function Intentions({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const sp = await searchParams
  const statut = FILTRES.some(f => f[0] === sp.statut) ? sp.statut! : 'nouvelle'
  const { data } = await supabaseAdmin().from('intentions_messe').select('*').eq('statut', statut).order('cree_le', { ascending: false }).limit(300)
  const liste = (data ?? []) as IntentionMesse[]
  return (
    <>
      <div className="a-tete"><div><h1>Intentions de messe</h1><p>Demandes envoyées depuis le formulaire du site. Rappelez la personne pour confirmer la date et l’offrande.</p></div></div>
      <nav className="a-filtres">{FILTRES.map(([k, l]) => <Link key={k} href={`/admin/intentions?statut=${k}`} aria-current={k === statut ? 'page' : undefined}>{l}</Link>)}</nav>
      {liste.length ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {liste.map(i => (
            <article className="a-intention" key={i.id}>
              <div className="aide">Reçue le {dateLongue(i.cree_le)} à {heure(i.cree_le)}</div>
              <strong>{i.nom}</strong>
              <div><a href={`tel:${i.telephone.replace(/[^\d+]/g, '')}`}>{i.telephone}</a>{i.email && <> · <a href={`mailto:${i.email}`}>{i.email}</a></>}</div>
              <p style={{ margin: '4px 0', whiteSpace: 'pre-wrap' }}>{i.intention}</p>
              {(i.date_souhaitee || i.messe_souhaitee) && <div className="aide">Souhait : {[i.date_souhaitee && dateLongue(i.date_souhaitee), i.messe_souhaitee].filter(Boolean).join(' · ')}</div>}
              <div className="actions">
                {i.statut !== 'traitee' && <BoutonAction className="a-btn plein" action={changerStatutIntention.bind(null, i.id, 'traitee')}>Marquer traitée</BoutonAction>}
                {i.statut !== 'archivee' && <BoutonAction action={changerStatutIntention.bind(null, i.id, 'archivee')}>Archiver</BoutonAction>}
                {i.statut !== 'nouvelle' && <BoutonAction action={changerStatutIntention.bind(null, i.id, 'nouvelle')}>Remettre en nouvelle</BoutonAction>}
                <BoutonAction className="a-btn danger" action={supprimerIntention.bind(null, i.id)} confirmer="Supprimer définitivement cette demande ?">Supprimer</BoutonAction>
              </div>
            </article>
          ))}
        </div>
      ) : <p className="aide">Aucune demande dans cette catégorie.</p>}
    </>
  )
}
