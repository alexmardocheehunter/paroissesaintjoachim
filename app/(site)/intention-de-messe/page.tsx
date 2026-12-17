import type { Metadata } from 'next'
import Link from 'next/link'
import { EntetePage } from '@/components/site/EntetePage'
import { FormulaireIntention } from '@/components/site/FormulaireIntention'
import { getHoraires, getParametres } from '@/lib/data'

export const revalidate = 300
export const metadata: Metadata = { title: 'Intention de messe', description: 'Demander une messe à une intention particulière à la paroisse Saint Joachim.' }

export default async function Intention() {
  const [groupes, p] = await Promise.all([getHoraires(), getParametres()])
  const messes = groupes.flatMap(g => g.horaires.filter(h => h.est_messe && h.heure)
    .map(h => `${g.titre} ${+h.heure!.slice(0, 2)} h ${h.heure!.slice(3, 5)} · ${h.description}`))
  return (
    <>
      <EntetePage plaque="INTENTION DE MESSE" titre="Faire célébrer une messe" intro="Pour un défunt, une action de grâce, un malade, une famille… Envoyez votre demande, le secrétariat vous recontacte pour confirmer." />
      <section className="section">
        <div className="wrap deux-col">
          <FormulaireIntention messes={messes} />
          <aside className="encart">
            <h2>Bon à savoir</h2>
            <p>L’offrande de messe se remet au secrétariat ou selon les indications données lors de la confirmation.</p>
            {p.paroisse.secretariat && <p><strong>Secrétariat :</strong> {p.paroisse.secretariat}</p>}
            {p.paroisse.telephone && <p><strong>Téléphone :</strong> <a href={`tel:${p.paroisse.telephone.replace(/[^\d+]/g, '')}`}>{p.paroisse.telephone}</a></p>}
            <p><Link href="/confidentialite">Comment vos données sont utilisées</Link></p>
          </aside>
        </div>
      </section>
    </>
  )
}
