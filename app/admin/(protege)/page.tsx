import Link from 'next/link'
import { supabaseAdmin } from '@/lib/supabase'

async function compter(table: string, filtre?: [string, string]) {
  let q = supabaseAdmin().from(table).select('*', { count: 'exact', head: true })
  if (filtre) q = q.eq(filtre[0], filtre[1])
  const { count } = await q
  return count ?? 0
}

export default async function TableauDeBord() {
  const [nouvelles, albums, photos, articles, evts] = await Promise.all([
    compter('intentions_messe', ['statut', 'nouvelle']), compter('albums'), compter('photos'), compter('articles'),
    supabaseAdmin().from('evenements').select('*', { count: 'exact', head: true }).gte('debut', new Date().toISOString()).then(r => r.count ?? 0),
  ])
  const tuiles = [
    ['/admin/flash', 'Infos flash', 'Messages en haut de page'],
    ['/admin/annonces', 'Annonces', 'Annonces de la semaine'],
    ['/admin/actualites', 'Actualités', `${articles} article${articles > 1 ? 's' : ''}`],
    ['/admin/agenda', 'Agenda', `${evts} rendez-vous à venir`],
    ['/admin/horaires', 'Horaires', 'Messes, confessions, adoration'],
    ['/admin/photos', 'Photos', `${albums} album${albums > 1 ? 's' : ''}, ${photos} photo${photos > 1 ? 's' : ''}`],
    ['/admin/mouvements', 'Mouvements', 'OPPJ, JEC, chorales…'],
    ['/admin/pages', 'Pages', 'Sacrements, la paroisse…'],
    ['/admin/intentions', 'Intentions de messe', nouvelles ? `${nouvelles} nouvelle${nouvelles > 1 ? 's' : ''} demande${nouvelles > 1 ? 's' : ''}` : 'Aucune nouvelle demande'],
    ['/admin/parametres', 'Paramètres', 'Coordonnées, accueil, mot du curé, dons'],
  ]
  return (
    <>
      <div className="a-tete"><div><h1>Tableau de bord</h1><p>Chaque modification est visible sur le site dès l’enregistrement.</p></div></div>
      {nouvelles > 0 && <p className="a-message" style={{ marginBottom: 16 }}><Link href="/admin/intentions">{nouvelles} nouvelle{nouvelles > 1 ? 's' : ''} intention{nouvelles > 1 ? 's' : ''} de messe à traiter →</Link></p>}
      <div className="a-tuiles">{tuiles.map(([h, t, s]) => <Link key={h} className="a-tuile" href={h}><b>{t}</b><span>{s}</span></Link>)}</div>
    </>
  )
}
