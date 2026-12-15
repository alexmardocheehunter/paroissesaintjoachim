import type { Metadata } from 'next'
import { EntetePage } from '@/components/site/EntetePage'
import { getAnnonces } from '@/lib/data'

export const revalidate = 300
export const metadata: Metadata = { title: 'Annonces', description: 'Les annonces de la semaine à la paroisse Saint Joachim.' }

export default async function Annonces() {
  const annonces = await getAnnonces(50)
  return (
    <>
      <EntetePage plaque="ANNONCES" titre="Les annonces de la semaine" />
      <section className="section">
        <div className="wrap">
          {annonces.length ? (
            <div className="annonces annonces-page">
              {annonces.map(a => (
                <div className="annonce" key={a.id}><span className="tag">{a.etiquette}</span><h2 style={{ fontFamily: 'var(--f-texte)', textTransform: 'none', letterSpacing: 0, fontWeight: 700, fontSize: 20, margin: '4px 0 6px' }}>{a.titre}</h2>{a.texte && <p>{a.texte}</p>}</div>
              ))}
            </div>
          ) : <p className="vide">Pas d&apos;annonce cette semaine.</p>}
        </div>
      </section>
    </>
  )
}
