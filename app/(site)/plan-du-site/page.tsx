import type { Metadata } from 'next'
import Link from 'next/link'
import { EntetePage } from '@/components/site/EntetePage'
import { getPages } from '@/lib/data'

export const revalidate = 300
export const metadata: Metadata = { title: 'Plan du site' }

const FIXES = [
  ['/', 'Accueil'], ['/horaires', 'Horaires des messes'], ['/actualites', 'Actualités'], ['/annonces', 'Annonces'],
  ['/agenda', 'Agenda'], ['/mouvements', 'Mouvements et groupes'], ['/photos', 'Photos'],
  ['/intention-de-messe', 'Intention de messe'], ['/don', 'Faire un don'], ['/contact', 'Contact et accès'],
]

export default async function Plan() {
  const pages = await getPages()
  return (
    <>
      <EntetePage plaque="PLAN DU SITE" titre="Plan du site" />
      <section className="section"><div className="wrap texte-riche">
        <ul>
          {FIXES.map(([h, l]) => <li key={h}><Link href={h}>{l}</Link></li>)}
          {pages.map(p => <li key={p.slug}><Link href={`/${p.slug}`}>{p.titre}</Link></li>)}
        </ul>
      </div></section>
    </>
  )
}
