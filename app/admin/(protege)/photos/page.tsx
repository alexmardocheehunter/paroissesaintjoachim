import Link from 'next/link'
import { FormulaireRessource } from '@/components/admin/FormulaireRessource'
import { urlBaseImages } from '@/lib/admin-data'
import { dateLongue } from '@/lib/format'
import { RESSOURCES } from '@/lib/ressources'
import { supabaseAdmin } from '@/lib/supabase'

export default async function AlbumsAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams
  const { data } = await supabaseAdmin().from('albums').select('*, photos!photos_album_id_fkey(count)').order('date_evenement', { ascending: false, nullsFirst: false }).order('cree_le', { ascending: false })
  const albums = (data ?? []) as { id: string; titre: string; date_evenement: string | null; publie: boolean; photos: { count: number }[] }[]
  return (
    <>
      <div className="a-tete"><div><h1>Albums photo</h1><p>Créez un album par événement, puis ajoutez les photos depuis l’ordinateur ou le téléphone.</p></div></div>
      {sp.supprime && <p className="a-message" style={{ marginBottom: 16 }}>Album supprimé.</p>}
      {albums.length > 0 && (
        <table className="a-table" style={{ marginBottom: 24 }}>
          <thead><tr><th>Album</th><th className="opt">Date</th><th className="opt">Photos</th><th className="opt">Publié</th></tr></thead>
          <tbody>{albums.map(a => (
            <tr key={a.id}>
              <td><Link href={`/admin/photos/${a.id}`}>{a.titre}</Link></td>
              <td className="opt">{a.date_evenement ? dateLongue(a.date_evenement) : '—'}</td>
              <td className="opt">{a.photos?.[0]?.count ?? 0}</td>
              <td className="opt"><span className={`pastille ${a.publie ? 'oui' : 'non'}`}>{a.publie ? 'Oui' : 'Non'}</span></td>
            </tr>
          ))}</tbody>
        </table>
      )}
      <section className="a-panneau">
        <h2>Nouvel album</h2>
        <FormulaireRessource cle="albums" id={null} champs={RESSOURCES.albums.champs} valeurs={{ date_evenement: new Date().toISOString().slice(0, 10) }} urlBase={urlBaseImages()} libelle="Créer l’album" />
      </section>
    </>
  )
}
