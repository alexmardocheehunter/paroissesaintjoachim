import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EntetePage } from '@/components/site/EntetePage'
import { Galerie } from '@/components/site/Galerie'
import { getAlbum } from '@/lib/data'
import { dateLongue } from '@/lib/format'
import { urlMiniature } from '@/lib/supabase'
import { photosVue } from '@/lib/vues'

export const revalidate = 300
// Pages générées à la première visite puis mises en cache (ISR).
export function generateStaticParams() { return [] }

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getAlbum((await params).slug)
  if (!a) return {}
  const img = urlMiniature(a.photos[0]?.chemin)
  return { title: a.titre, description: a.description ?? `${a.nb_photos} photos`, openGraph: { title: a.titre, images: img ? [img] : undefined } }
}

export default async function AlbumPage({ params }: Props) {
  const a = await getAlbum((await params).slug)
  if (!a) notFound()
  return (
    <>
      <EntetePage plaque="MÉDIATHÈQUE" titre={a.titre} intro={a.description} fil={{ href: '/photos', label: 'Tous les albums' }} />
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <p className="meta">{dateLongue(a.date_evenement)} · {a.nb_photos} photo{a.nb_photos > 1 ? 's' : ''}</p>
          {a.nb_photos ? <Galerie photos={photosVue(a.photos)} variante="mosaique" /> : <p className="vide">Cet album est vide.</p>}
        </div>
      </section>
    </>
  )
}
