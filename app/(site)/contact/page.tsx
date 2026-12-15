import type { Metadata } from 'next'
import { NousTrouver } from '@/components/site/NousTrouver'
import { getParametres } from '@/lib/data'

export const revalidate = 300
export const metadata: Metadata = { title: 'Contact et accès', description: 'Adresse, secrétariat, téléphone et itinéraire de la paroisse Saint Joachim.' }

export default async function Contact() {
  const { paroisse } = await getParametres()
  return (
    <section className="section bg-beige">
      <NousTrouver p={paroisse} titreNiveau="h1" />
    </section>
  )
}
