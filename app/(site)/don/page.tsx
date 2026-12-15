import type { Metadata } from 'next'
import { EntetePage } from '@/components/site/EntetePage'
import { getParametres } from '@/lib/data'

export const revalidate = 300
export const metadata: Metadata = { title: 'Faire un don', description: 'Soutenir la paroisse Saint Joachim par mobile money ou virement.' }

export default async function Don() {
  const { don, paroisse } = await getParametres()
  const usages = [don.usage_1, don.usage_2, don.usage_3].filter(Boolean)
  return (
    <>
      <EntetePage plaque="SOUTENIR LA PAROISSE" titre="Votre don fait vivre la paroisse" intro={don.texte} />
      <section className="section">
        <div className="wrap don">
          <div className="texte">
            <h2 className="titre-section">À quoi sert <em>votre don</em></h2>
            <ul className="usages">{usages.map((u, i) => <li key={i}><b>{String(i + 1).padStart(2, '0')}</b><span>{u}</span></li>)}</ul>
          </div>
          <div>
            {don.moyens.length ? (
              <ul className="moyens-liste">
                {don.moyens.map((m, i) => (
                  <li key={i}><b>{m.nom}</b>{m.numero && <span className="num">{m.numero}</span>}{m.titulaire && <div className="aide">Au nom de : {m.titulaire}</div>}</li>
                ))}
              </ul>
            ) : (
              <div className="encart">
                <h2>Numéros officiels</h2>
                <p>Les numéros de mobile money et les coordonnées bancaires seront publiés ici après validation par le trésorier de la paroisse.</p>
                {paroisse.telephone && <p>En attendant, renseignez-vous auprès du secrétariat : {paroisse.telephone}.</p>}
              </div>
            )}
            <p className="aide" style={{ marginTop: 16, fontSize: 15, color: 'var(--encre-douce)' }}>Ne faites un don qu’aux numéros affichés sur ce site ou au secrétariat. La paroisse ne demande jamais de don par message privé.</p>
          </div>
        </div>
      </section>
    </>
  )
}
