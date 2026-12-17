'use client'
import { useState, useTransition } from 'react'
import { definirCouverture, deplacerPhoto, modifierLegende, supprimerPhoto } from '@/app/actions/admin'

export function PhotoAdmin({ albumId, id, mini, legende, couverture, premiere, derniere }: {
  albumId: string; id: string; mini: string; legende: string | null; couverture: boolean; premiere: boolean; derniere: boolean
}) {
  const [texte, setTexte] = useState(legende ?? '')
  const [enCours, demarrer] = useTransition()
  const [note, setNote] = useState('')
  const lancer = (f: () => Promise<unknown>, msg = '') => demarrer(async () => { try { await f(); setNote(msg) } catch { setNote('Échec') } })
  return (
    <figure className={`a-photo ${couverture ? 'couverture' : ''}`} aria-busy={enCours}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mini} alt={texte} loading="lazy" />
      {couverture && <span className="badge">Couverture</span>}
      <input value={texte} placeholder="Légende (facultatif)" maxLength={300} aria-label="Légende"
        onChange={e => setTexte(e.target.value)} onBlur={() => texte !== (legende ?? '') && lancer(() => modifierLegende(id, texte), 'Légende enregistrée')} />
      <div className="outils">
        <button type="button" disabled={premiere || enCours} onClick={() => lancer(() => deplacerPhoto(albumId, id, -1))} aria-label="Avancer">←</button>
        <button type="button" disabled={derniere || enCours} onClick={() => lancer(() => deplacerPhoto(albumId, id, 1))} aria-label="Reculer">→</button>
        {!couverture && <button type="button" disabled={enCours} onClick={() => lancer(() => definirCouverture(albumId, id))}>Couverture</button>}
        <button type="button" className="danger" disabled={enCours}
          onClick={() => { if (confirm('Supprimer cette photo ?')) lancer(() => supprimerPhoto(id)) }}>Supprimer</button>
      </div>
      {note && <small>{note}</small>}
    </figure>
  )
}
