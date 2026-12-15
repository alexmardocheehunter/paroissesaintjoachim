'use client'
import { useEffect, useState } from 'react'
import type { HoraireGroupe } from '@/lib/types'

const hh = (t: string) => `${+t.slice(0, 2)} h ${t.slice(3, 5)}`
const ONGLET_COURT: Record<string, string> = { 'Lundi au vendredi': 'Semaine', 'Confessions et adoration': 'Confessions' }

export function HorairesCartes({ groupes, onglets = true }: { groupes: HoraireGroupe[]; onglets?: boolean }) {
  const [auj, setAuj] = useState<number | null>(null)
  const [actif, setActif] = useState<string | null>(null)
  useEffect(() => {
    const j = new Date().getDay()
    setAuj(j)
    const g = groupes.find(x => x.jours.includes(j)) ?? groupes.find(x => x.jours.includes(0)) ?? groupes[0]
    setActif(g?.id ?? null)
  }, [groupes])
  const courant = actif ?? groupes.find(x => x.jours.includes(0))?.id ?? groupes[0]?.id

  if (!groupes.length) return <p className="vide">Les horaires seront bientôt publiés.</p>
  return (
    <>
      {onglets && (
        <div className="onglets" role="tablist" aria-label="Choisir un jour">
          {groupes.map(g => (
            <button key={g.id} role="tab" aria-selected={g.id === courant} aria-controls={`h-${g.id}`} onClick={() => setActif(g.id)}>
              {ONGLET_COURT[g.titre] ?? g.titre}
            </button>
          ))}
        </div>
      )}
      <div className={`horaires-grille ${onglets ? '' : 'page-h'}`}>
        {groupes.map(g => (
          <div key={g.id} id={`h-${g.id}`} role={onglets ? 'tabpanel' : undefined}
            className={`carte-h monte ${auj !== null && g.jours.includes(auj) ? 'aujourdhui' : ''} ${g.id === courant ? 'actif' : ''}`}>
            <span className="badge-auj">Aujourd&apos;hui</span>
            <h3>{g.titre}</h3>
            {g.sous_titre && <div className="sous">{g.sous_titre}</div>}
            <ul>
              {g.horaires.map(h => (
                <li key={h.id}><span className="heure">{h.heure ? hh(h.heure) : h.libelle}</span><span className="quoi">{h.description}</span></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  )
}
