import type { Metadata } from 'next'
import { EntetePage } from '@/components/site/EntetePage'
import { getEvenementsAVenir } from '@/lib/data'
import { dateLongue, heure, jourNumero, jourSemaine, moisCourt } from '@/lib/format'

export const revalidate = 300
export const metadata: Metadata = { title: 'Agenda', description: 'Les prochains rendez-vous de la paroisse Saint Joachim.' }

export default async function Agenda() {
  const evts = await getEvenementsAVenir(100)
  return (
    <>
      <EntetePage plaque="AGENDA" titre="Les prochains rendez-vous" />
      <section className="section">
        <div className="wrap">
          {evts.length ? (
            <div className="liste-evts">
              {evts.map(e => (
                <div className="evt" id={`evt-${e.id}`} key={e.id}>
                  <div className="date"><div className="jour">{jourNumero(e.debut)}</div><span className="mois">{moisCourt(e.debut)}</span></div>
                  <div>
                    <h3>{e.titre}</h3>
                    <p>{jourSemaine(e.debut)} {dateLongue(e.debut)} · {heure(e.debut)}{e.fin ? ` à ${heure(e.fin)}` : ''}{e.lieu ? ` · ${e.lieu}` : ''}</p>
                    {e.description && <p className="desc">{e.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="vide">Aucun rendez-vous programmé pour le moment.</p>}
        </div>
      </section>
    </>
  )
}
