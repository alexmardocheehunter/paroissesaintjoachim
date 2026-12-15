import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Cellule } from '@/components/admin/Cellule'
import { lister } from '@/lib/admin-data'
import { GENERIQUES, RESSOURCES } from '@/lib/ressources'


export default async function Liste({ params, searchParams }: { params: Promise<{ cle: string }>; searchParams: Promise<Record<string, string>> }) {
  const { cle } = await params
  const sp = await searchParams
  if (!GENERIQUES.includes(cle)) notFound()
  const r = RESSOURCES[cle]
  const lignes = await lister(r)
  const champ = (n: string) => r.champs.find(c => c.nom === n)
  return (
    <>
      <div className="a-tete">
        <div><h1>{r.titre}</h1>{r.aide && <p>{r.aide}</p>}</div>
        <Link className="a-btn plein" href={`/admin/${cle}/nouveau`}>+ {r.feminin ? 'Nouvelle' : 'Nouvel'} {r.singulier}</Link>
      </div>
      {sp.ok && <p className="a-message" style={{ marginBottom: 16 }}>Enregistré. Le site est à jour.</p>}
      {sp.supprime && <p className="a-message" style={{ marginBottom: 16 }}>Supprimé.</p>}
      {lignes.length ? (
        <table className="a-table">
          <thead><tr>{r.liste.map((n, i) => <th key={n} className={i > 0 ? 'opt' : ''}>{champ(n)?.label ?? n}</th>)}</tr></thead>
          <tbody>
            {lignes.map(l => {
              const id = String(l[r.pk])
              return (
                <tr key={id}>
                  {r.liste.map((n, i) => (
                    <td key={n} className={i > 0 ? 'opt' : ''}>
                      {i === 0 ? <Link href={`/admin/${cle}/${encodeURIComponent(id)}`}><Cellule champ={champ(n)} valeur={l[n]} /></Link> : <Cellule champ={champ(n)} valeur={l[n]} />}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : <p className="aide">Rien pour le moment.</p>}
    </>
  )
}
