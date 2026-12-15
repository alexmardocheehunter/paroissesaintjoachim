import type { Metadata } from 'next'
import Link from 'next/link'
import { EntetePage } from '@/components/site/EntetePage'
import { Photo } from '@/components/site/Photo'
import { getAlbums } from '@/lib/data'
import { dateLongue } from '@/lib/format'

export const revalidate = 300
export const metadata: Metadata = { title: 'Photos', description: 'Les albums photo des événements de la paroisse Saint Joachim.' }

export default async function Photos() {
  const albums = (await getAlbums()).filter(a => a.nb_photos > 0)
  return (
    <>
      <EntetePage plaque="MÉDIATHÈQUE" titre="Les albums photo" intro="Les célébrations et les événements de la paroisse, en images." />
      <section className="section">
        <div className="wrap">
          {albums.length ? (
            <div className="grille">
              {albums.map(a => (
                <Link className="carte" href={`/photos/${a.slug}`} key={a.id}>
                  <Photo chemin={a.photos[0]?.chemin} mini alt="" />
                  <div className="corps">
                    <div className="meta">{dateLongue(a.date_evenement)} · {a.nb_photos} photo{a.nb_photos > 1 ? 's' : ''}</div>
                    <h2><span className="souligne">{a.titre}</span></h2>
                  </div>
                </Link>
              ))}
            </div>
          ) : <p className="vide">Aucun album pour le moment.</p>}
        </div>
      </section>
    </>
  )
}
