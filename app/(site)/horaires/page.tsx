import type { Metadata } from 'next'
import Link from 'next/link'
import { EntetePage } from '@/components/site/EntetePage'
import { HorairesCartes } from '@/components/site/HorairesCartes'
import { ProchaineMesse } from '@/components/site/ProchaineMesse'
import { getHoraires, getParametres } from '@/lib/data'
import { messesParJour } from '@/lib/vues'

export const revalidate = 300
export const metadata: Metadata = { title: 'Horaires des messes', description: 'Messes, confessions et adoration à la paroisse Saint Joachim.' }

export default async function Horaires() {
  const [groupes, p] = await Promise.all([getHoraires(), getParametres()])
  return (
    <>
      <EntetePage plaque="CÉLÉBRATIONS" titre="Horaires des messes" intro="Messes de la semaine et du dimanche, confessions et adoration. Les changements ponctuels sont signalés dans les infos en haut de page." />
      <ProchaineMesse messes={messesParJour(groupes)} />
      <section className="section">
        <div className="wrap">
          <HorairesCartes groupes={groupes} onglets={false} />
          <p style={{ marginTop: 32 }}>Pour une messe à une intention particulière, <Link href="/intention-de-messe">faites votre demande en ligne</Link>.
            {p.paroisse.secretariat && <> Secrétariat : {p.paroisse.secretariat}.</>}</p>
        </div>
      </section>
    </>
  )
}
