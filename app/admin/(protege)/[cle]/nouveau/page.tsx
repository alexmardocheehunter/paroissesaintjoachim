import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FormulaireRessource } from '@/components/admin/FormulaireRessource'
import { urlBaseImages } from '@/lib/admin-data'
import { GENERIQUES, RESSOURCES } from '@/lib/ressources'

export default async function Nouveau({ params }: { params: Promise<{ cle: string }> }) {
  const { cle } = await params
  if (!GENERIQUES.includes(cle)) notFound()
  const r = RESSOURCES[cle]
  const valeurs: Record<string, unknown> = {}
  for (const c of r.champs) if (c.type === 'date' && c.requis) valeurs[c.nom] = new Date().toISOString().slice(0, 10)
  return (
    <>
      <p><Link href={`/admin/${cle}`}>← {r.titre}</Link></p>
      <div className="a-tete"><h1>{r.feminin ? 'Nouvelle' : 'Nouvel'} {r.singulier}</h1></div>
      <div className="a-panneau"><FormulaireRessource cle={cle} id={null} champs={r.champs} valeurs={valeurs} urlBase={urlBaseImages()} libelle="Créer" /></div>
    </>
  )
}
