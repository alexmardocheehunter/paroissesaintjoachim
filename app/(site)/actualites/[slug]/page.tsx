import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EntetePage } from '@/components/site/EntetePage'
import { getArticle } from '@/lib/data'
import { dateLongue } from '@/lib/format'
import { urlImage } from '@/lib/supabase'
import { TexteRiche } from '@/lib/texte'

export const revalidate = 300

// Pages générées à la première visite puis mises en cache (ISR).
export function generateStaticParams() { return [] }

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getArticle((await params).slug)
  if (!a) return {}
  const img = urlImage(a.image_chemin)
  return { title: a.titre, description: a.resume ?? undefined, openGraph: { title: a.titre, description: a.resume ?? undefined, images: img ? [img] : undefined, type: 'article' } }
}

export default async function ArticlePage({ params }: Props) {
  const a = await getArticle((await params).slug)
  if (!a) notFound()
  const img = urlImage(a.image_chemin)
  return (
    <article>
      <EntetePage plaque={a.categorie.toUpperCase()} titre={a.titre} intro={a.resume} fil={{ href: '/actualites', label: 'Toutes les actualités' }} />
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <p className="meta">{dateLongue(a.date_publication)} · {a.auteur}</p>
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" style={{ display: 'block', width: 'auto', height: 'auto', maxWidth: 'min(100%, 960px)', maxHeight: '85vh', margin: '8px 0 32px' }} />
          )}
          <TexteRiche texte={a.contenu} />
        </div>
      </section>
    </article>
  )
}
