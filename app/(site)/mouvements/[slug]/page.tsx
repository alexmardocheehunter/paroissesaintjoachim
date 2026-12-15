import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EntetePage } from '@/components/site/EntetePage'
import { getMouvement } from '@/lib/data'
import { urlImage } from '@/lib/supabase'
import { TexteRiche } from '@/lib/texte'

export const revalidate = 300
// Pages générées à la première visite puis mises en cache (ISR).
export function generateStaticParams() { return [] }

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await getMouvement((await params).slug)
  return m ? { title: m.nom, description: m.sous_titre ?? undefined } : {}
}

export default async function MouvementPage({ params }: Props) {
  const m = await getMouvement((await params).slug)
  if (!m) notFound()
  const img = urlImage(m.image_chemin)
  return (
    <>
      <EntetePage plaque="VIE PAROISSIALE" titre={m.nom} intro={m.sous_titre} fil={{ href: '/mouvements', label: 'Tous les mouvements' }} />
      <section className="section">
        <div className="wrap deux-col">
          <div>
            {img && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt="" style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', marginBottom: 28 }} />
            )}
            {m.description ? <TexteRiche texte={m.description} /> : <p className="vide">Présentation à venir.</p>}
          </div>
          <aside className="encart">
            <h2>En pratique</h2>
            {m.horaire && <p><strong>Rencontres :</strong> {m.horaire}</p>}
            {m.contact && <p><strong>Contact :</strong> {m.contact}</p>}
            {!m.horaire && !m.contact && <p>Renseignez-vous auprès du secrétariat de la paroisse.</p>}
          </aside>
        </div>
      </section>
    </>
  )
}
