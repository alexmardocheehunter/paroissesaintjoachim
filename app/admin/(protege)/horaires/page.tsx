import { supprimerRessource } from '@/app/actions/admin'
import { BoutonAction } from '@/components/admin/BoutonAction'
import { FormulaireRessource } from '@/components/admin/FormulaireRessource'
import { lister, urlBaseImages } from '@/lib/admin-data'
import { heure } from '@/lib/format'
import { RESSOURCES } from '@/lib/ressources'

export default async function HorairesAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams
  const G = RESSOURCES.groupes, C = RESSOURCES.creneaux
  const [groupes, creneaux] = await Promise.all([lister(G), lister(C, 1000)])
  const base = urlBaseImages()
  return (
    <>
      <div className="a-tete"><div><h1>Horaires</h1><p>Chaque carte correspond à un bloc de la page « Horaires » (ex. Dimanche). Ajoutez les créneaux dans chaque carte.</p></div></div>
      {(sp.ok || sp.supprime) && <p className="a-message" style={{ marginBottom: 16 }}>{sp.ok ? 'Enregistré. Le site est à jour.' : 'Supprimé.'}</p>}
      {groupes.map(g => {
        const gid = String(g.id)
        const lignes = creneaux.filter(c => c.groupe_id === gid)
        return (
          <section className="a-panneau" key={gid}>
            <h2>{String(g.titre)}</h2>
            <details><summary className="aide">Modifier la carte</summary>
              <div style={{ marginTop: 12 }}><FormulaireRessource key={JSON.stringify(g)} cle="groupes" id={gid} champs={G.champs} valeurs={g} urlBase={base} compact /></div>
              <p style={{ marginTop: 12 }}><BoutonAction className="a-btn danger" action={supprimerRessource.bind(null, 'groupes', gid)} confirmer="Supprimer cette carte et tous ses créneaux ?">Supprimer la carte</BoutonAction></p>
            </details>
            <div className="a-creneaux">
              {lignes.map(c => (
                <details className="a-creneau" key={String(c.id)}>
                  <summary>{c.heure ? heure(String(c.heure)) : String(c.libelle ?? '')} · {String(c.description)} {c.est_messe ? '' : <span className="pastille">pas une messe</span>}</summary>
                  <div style={{ marginTop: 10 }}>
                    <FormulaireRessource key={JSON.stringify(c)} cle="creneaux" id={String(c.id)} champs={C.champs} valeurs={c} urlBase={base} compact />
                    <p style={{ marginTop: 10 }}><BoutonAction className="a-btn danger" action={supprimerRessource.bind(null, 'creneaux', String(c.id))} confirmer="Supprimer ce créneau ?">Supprimer le créneau</BoutonAction></p>
                  </div>
                </details>
              ))}
              <details className="a-creneau">
                <summary>+ Ajouter un créneau</summary>
                <div style={{ marginTop: 10 }}><FormulaireRessource cle="creneaux" id={null} champs={C.champs} valeurs={{ groupe_id: gid, ordre: lignes.length + 1 }} urlBase={base} libelle="Ajouter" compact /></div>
              </details>
            </div>
          </section>
        )
      })}
      <section className="a-panneau">
        <h2>Nouvelle carte d’horaires</h2>
        <FormulaireRessource cle="groupes" id={null} champs={G.champs} valeurs={{ ordre: groupes.length + 1 }} urlBase={base} libelle="Créer la carte" compact />
      </section>
    </>
  )
}
