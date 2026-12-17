import type { Metadata } from 'next'
import Link from 'next/link'
import { EntetePage } from '@/components/site/EntetePage'
import { Photo } from '@/components/site/Photo'
import { Plaque } from '@/components/site/Plaque'
import { getArticles } from '@/lib/data'
import { dateLongue } from '@/lib/format'

export const revalidate = 300
export const metadata: Metadata = { title: 'Actualités', description: 'La vie de la paroisse Saint Joachim d’Angré Extension.' }

export default async function Actualites() {
  const articles = await getArticles(60)
  return (
    <>
      <EntetePage plaque="ACTUALITÉS" titre="La vie de la paroisse" />
      <section className="section">
        <div className="wrap">
          {articles.length ? (
            <div className="grille">
              {articles.map(a => (
                <Link className="carte" href={`/actualites/${a.slug}`} key={a.id}>
                  <Photo chemin={a.image_chemin} mini alt=""><Plaque className="sur-photo">{a.categorie.toUpperCase()}</Plaque></Photo>
                  <div className="corps">
                    <div className="meta">{dateLongue(a.date_publication)}</div>
                    <h2><span className="souligne">{a.titre}</span></h2>
                    {a.resume && <p>{a.resume}</p>}
                  </div>
                </Link>
              ))}
            </div>
          ) : <p className="vide">Aucune actualité pour le moment.</p>}
          <p style={{ marginTop: 40 }}><Link className="lien-fleche" href="/annonces">Voir les annonces de la semaine</Link></p>
        </div>
      </section>
    </>
  )
}
