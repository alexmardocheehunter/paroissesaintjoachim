import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supprimerRessource } from '@/app/actions/admin'
import { BoutonAction } from '@/components/admin/BoutonAction'
import { EnvoiPhotos } from '@/components/admin/EnvoiPhotos'
import { FormulaireRessource } from '@/components/admin/FormulaireRessource'
import { PhotoAdmin } from '@/components/admin/PhotoAdmin'
import { urlBaseImages } from '@/lib/admin-data'
import { RESSOURCES } from '@/lib/ressources'
import { supabaseAdmin, urlMiniature } from '@/lib/supabase'

export default async function AlbumAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const { id } = await params
  const sp = await searchParams
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const db = supabaseAdmin()
  const [{ data: album }, { data: photos }] = await Promise.all([
    db.from('albums').select('*').eq('id', id).maybeSingle(),
    db.from('photos').select('*').eq('album_id', id).order('ordre').order('cree_le'),
  ])
  if (!album) notFound()
  const liste = (photos ?? []) as { id: string; chemin: string; legende: string | null }[]
  const couverture = album.couverture_id ?? liste[0]?.id
  return (
    <>
      <p><Link href="/admin/photos">← Albums photo</Link></p>
      <div className="a-tete">
        <div><h1>{album.titre}</h1><p>{liste.length} photo{liste.length > 1 ? 's' : ''}</p></div>
        <Link className="a-btn ligne" href={`/photos/${album.slug}`} target="_blank">Voir sur le site ↗</Link>
      </div>
      {sp.ok && <p className="a-message" style={{ marginBottom: 16 }}>Album créé. Ajoutez maintenant les photos.</p>}
      <section className="a-panneau"><EnvoiPhotos albumId={id} /></section>
      {liste.length > 0 && (
        <section className="a-panneau">
          <h2>Photos de l’album</h2>
          <p className="aide" style={{ marginTop: -6 }}>La photo de couverture apparaît en premier sur le site. La légende s’enregistre quand vous quittez le champ.</p>
          <div className="a-photos">
            {liste.map((p, i) => (
              <PhotoAdmin key={p.id} albumId={id} id={p.id} mini={urlMiniature(p.chemin)!} legende={p.legende}
                couverture={p.id === couverture} premiere={i === 0} derniere={i === liste.length - 1} />
            ))}
          </div>
        </section>
      )}
      <section className="a-panneau">
        <h2>Informations de l’album</h2>
        <FormulaireRessource key={JSON.stringify(album)} cle="albums" id={id} champs={RESSOURCES.albums.champs} valeurs={album} urlBase={urlBaseImages()} />
      </section>
      <BoutonAction className="a-btn danger" action={supprimerRessource.bind(null, 'albums', id)} confirmer="Supprimer l’album et toutes ses photos ? Cette action est définitive.">Supprimer l’album</BoutonAction>
    </>
  )
}
