import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EntetePage } from '@/components/site/EntetePage'
import { getPage } from '@/lib/data'
import { TexteRiche } from '@/lib/texte'
import { sansProvisoire } from '@/lib/provisoire'

export const revalidate = 300
// Pages générées à la première visite puis mises en cache (ISR).
export function generateStaticParams() { return [] }

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPage((await params).slug)
  return p ? { title: p.titre, description: p.introduction ?? undefined } : {}
}

export default async function PageLibre({ params }: Props) {
  const page = await getPage((await params).slug)
  if (!page) notFound()
  return (
    <>
      <EntetePage plaque="PAROISSE SAINT JOACHIM" titre={page.titre} intro={page.introduction} />
      <section className="section"><div className="wrap">{sansProvisoire(page.contenu)
        ? <TexteRiche texte={page.contenu} />
        : <p className="vide">Cette page est en cours de rédaction.</p>}</div></section>
    </>
  )
}
