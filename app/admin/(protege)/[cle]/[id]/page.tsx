import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supprimerRessource } from '@/app/actions/admin'
import { BoutonAction } from '@/components/admin/BoutonAction'
import { FormulaireRessource } from '@/components/admin/FormulaireRessource'
import { lire, urlBaseImages } from '@/lib/admin-data'
import { GENERIQUES, RESSOURCES } from '@/lib/ressources'

const LIEN_PUBLIC: Record<string, (l: Record<string, unknown>) => string> = {
  actualites: l => `/actualites/${l.slug}`, mouvements: l => `/mouvements/${l.slug}`, pages: l => `/${l.slug}`,
}

export default async function Modifier({ params, searchParams }: { params: Promise<{ cle: string; id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { cle, id: brut } = await params
  const id = decodeURIComponent(brut)
  const sp = await searchParams
  if (!GENERIQUES.includes(cle)) notFound()
  const r = RESSOURCES[cle]
  const ligne = await lire(r, id)
  if (!ligne) notFound()
  const lien = LIEN_PUBLIC[cle]?.(ligne)
  return (
    <>
      <p><Link href={`/admin/${cle}`}>← {r.titre}</Link></p>
      <div className="a-tete">
        <h1>Modifier {r.feminin ? 'la' : 'le'} {r.singulier}</h1>
        {lien && <Link className="a-btn ligne" href={lien} target="_blank">Voir sur le site ↗</Link>}
      </div>
      {sp.ok && <p className="a-message" style={{ marginBottom: 16 }}>Enregistré. Le site est à jour.</p>}
      <div className="a-panneau"><FormulaireRessource key={JSON.stringify(ligne)} cle={cle} id={id} champs={r.champs} valeurs={ligne} urlBase={urlBaseImages()} /></div>
      <BoutonAction className="a-btn danger" action={supprimerRessource.bind(null, cle, id)} confirmer={`Supprimer définitivement ${r.feminin ? 'cette' : 'ce'} ${r.singulier} ?`}>Supprimer</BoutonAction>
    </>
  )
}
