import type { Metadata } from 'next'
import Link from 'next/link'
import { EntetePage } from '@/components/site/EntetePage'
import { Photo } from '@/components/site/Photo'
import { getMouvements } from '@/lib/data'

export const revalidate = 300
export const metadata: Metadata = { title: 'Mouvements et groupes', description: 'Mouvements, chorales et groupes de la paroisse Saint Joachim.' }

export default async function Mouvements() {
  const ms = await getMouvements()
  return (
    <>
      <EntetePage plaque="VIE PAROISSIALE" titre="Mouvements et groupes" intro="Chacun peut trouver sa place : jeunes, chorales, prière, communautés de quartier." />
      <section className="section">
        <div className="wrap">
          {ms.length ? (
            <div className="grille">
              {ms.map((m, i) => (
                <Link className="carte" href={`/mouvements/${m.slug}`} key={m.id}>
                  <Photo chemin={m.image_chemin} clair={i % 2 === 0} mini alt="" />
                  <div className="corps"><h2>{m.nom}</h2><p>{[m.sous_titre, m.horaire].filter(Boolean).join(' · ')}</p></div>
                </Link>
              ))}
            </div>
          ) : <p className="vide">La liste des mouvements sera bientôt publiée.</p>}
        </div>
      </section>
    </>
  )
}
